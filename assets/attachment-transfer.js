'use strict';

// The server only receives a nonce and ciphertext. The encrypted message carries
// the file description. Local media keys are never accepted from a peer.
const relayPartSize = 256 * 1024;
const relayUploadOffsets = new WeakMap();
function relayPartRequest(operation, args) {
  return relaySupabaseRequest('/rest/v1/rpc/vartalap_phone_file', {
    method: 'POST', body: {operation, account_key: relayIdentity.secret, args}
  });
}

function relayMediaDescriptor(media) {
  const {kind, name, latitude, longitude, size, mimeType} = media;
  if (kind === 'sticker' && Object.hasOwn(relayComposerStickers, name) ||
      kind === 'gif' && Object.hasOwn(relayComposerGifs, name)) return {kind, name};
  if (kind === 'location' && Number.isFinite(latitude) && Math.abs(latitude) <= 90 &&
      Number.isFinite(longitude) && Math.abs(longitude) <= 180) return {kind, latitude, longitude};
  if (!['audio','image','video','file'].includes(kind) || !Number.isInteger(size) ||
      size < 1 || size > relayComposerLimit) throw Error('Invalid attachment');
  const type = typeof mimeType === 'string' && mimeType.length <= 120 && /^(image|audio|video)\/[\w.+-]+(;[\w=., -]+)?$/i.test(mimeType)
    && mimeType.startsWith(kind + '/') ? mimeType : 'application/octet-stream';
  // Active formats such as SVG should never get an app-origin preview URL.
  if (type === 'application/octet-stream' || (kind === 'image' &&
      !/^image\/(jpeg|png|gif|webp|avif|bmp)$/i.test(type))) {
    return {kind:'file', size, mimeType:'application/octet-stream'};
  }
  const album = typeof media.album?.id === 'string' && /^[a-f0-9]{32}$/.test(media.album.id) &&
    Number.isSafeInteger(media.album.position) && media.album.position >= 0 &&
    (kind === 'image' || kind === 'video') ? {id: media.album.id, position: media.album.position} : null;
  return {kind, size, mimeType: type, ...(album ? {album} : {})};
}

function relayPartBase64(bytes) {
  let string = '';
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    string += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  }
  return btoa(string);
}

async function relayUploadMedia(connection, key, route, from, peer, message) {
  const media = relayMediaDescriptor(message.media);
  if (!media.size) return media;
  const file = await relayReadChatMedia(message.media.key, media.mimeType);
  if (!file || file.size !== media.size) throw Error('Missing attachment');
  let offsets = relayUploadOffsets.get(message);
  if (!offsets) relayUploadOffsets.set(message, offsets = new Map());
  for (let part = offsets.get(peer) || 0; part * relayPartSize < media.size; part++) {
    const raw = await file.slice(part * relayPartSize, (part + 1) * relayPartSize).arrayBuffer();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const params = relayPacketParams(route.route, from, peer, 'file:' + message.liveId + ':' + part, iv);
    const sealed = await crypto.subtle.encrypt(params, await route.key, raw);
    const bytes = new Uint8Array(12 + sealed.byteLength);
    bytes.set(iv);
    bytes.set(new Uint8Array(sealed), 12);
    if (!relayIsLiveConnection(connection) || state.blocked.includes(key) ||
        !state.chats[key]?.messages.includes(message) || !message.delivery.waiting.includes(peer)) return;
    const result = await relayPartRequest('put', {room: key.slice(5), peer, id: message.liveId, part,
      data: relayPartBase64(bytes), until: message.delivery.deadline});
    if (result.status === 'delivered') {
      relayAcceptLiveEvent(connection, key, peer, 'chat-receipt', {id:message.liveId});
      return;
    }
    if (result.status === 'unavailable') {
      relayExpireRecipient(connection, key, peer, message);
      return;
    }
    if (result.status === 'full') {
      connection.fileRetryAt = Date.now() + 30000;
      announce('File queue full. Attachments will retry automatically.');
      return;
    }
    if (result.status !== 'stored') throw Error('Pending file upload');
    offsets.set(peer, part + 1);
  }
  return media;
}

async function relaySaveIncomingMedia(connection, key, peer, me, route, body) {
  const media = relayMediaDescriptor(body.media);
  const account = relayActiveAccount().id;
  const target = {account, chat:key};
  if (media.size) {
    const chunks = [];
    for (let part = 0; part * relayPartSize < media.size; part++) {
      if (!relayIsLiveConnection(connection) || !relayComposerCanSend(target)) return false;
      const result = await relayPartRequest('get', {room:key.slice(5), peer, id:body.id, part});
      if (!result.data || result.data.length > 350000) return false;
      const bytes = Uint8Array.from(atob(result.data), ch => ch.charCodeAt(0));
      if (bytes.length !== Math.min(relayPartSize, media.size - part * relayPartSize) + 28) return false;
      const params = relayPacketParams(route.route, peer, me, 'file:' + body.id + ':' + part, bytes.subarray(0,12));
      chunks.push(await crypto.subtle.decrypt(params, await route.key, bytes.subarray(12)));
    }
    media.key = account + '/' + media.kind + '/' + relayId();
    await relayWriteChatMedia(media.key, new Blob(chunks, {type:media.mimeType}));
  }
  const saved = relayIsLiveConnection(connection) && relayComposerCanSend(target) &&
    relayAcceptLiveEvent(connection, key, peer, 'chat-text', {id:body.id, text:body.caption}, media);
  if (!saved && media.key) await relayDeleteChatMedia(media.key);
  return saved;
}

async function relayAcceptPhoneMessage(connection, key, peer, me, route, body) {
  if (!body.media) return relayAcceptLiveEvent(connection, key, peer, 'chat-text', body);
  if (typeof body.caption !== 'string' || !body.caption.trim() || body.caption.length > 2000 ||
      !state.chats[key]?.liveMembers?.includes(peer) || state.blocked.includes(key)) return false;
  if (state.chats[key].messages.some(m => !m.sent && m.liveSender === peer && m.liveId === body.id)) return true;
  // Poll and broadcast can arrive at the same time. Only save the file once.
  const transfers = connection.downloads ||= new Set();
  const token = peer + ':' + body.id;
  if (transfers.has(token) || transfers.size >= 3) return false;
  transfers.add(token);
  try {
    return await relaySaveIncomingMedia(connection, key, peer, me, route, body);
  } finally {
    transfers.delete(token);
  }
}
