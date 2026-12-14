'use strict';

// Keep credentials separate from chat snapshots and legacy local profiles.
// The IndexedDB transaction selects one key even when two tabs start together.
async function relayPhoneIdentity(create = false) {
  let candidate;
  if (create) {
    const keys = await crypto.subtle.generateKey({name: 'ECDH', namedCurve: 'P-256'}, false, ['deriveKey']);
    const raw = new Uint8Array(await crypto.subtle.exportKey('raw', keys.publicKey));
    const publicKey = Array.from(raw, byte => byte.toString(16).padStart(2, '0')).join('');
    candidate = {secret: relayId() + relayId(), privateKey: keys.privateKey, publicKey};
  }
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('vartalap-registration-v1', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('keys');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('keys', create ? 'readwrite' : 'readonly');
      const store = tx.objectStore('keys');
      const request = store.get('identity');
      request.onsuccess = () => {
        if (!request.result && candidate) store.add(candidate, 'identity');
      };
      tx.oncomplete = () => resolve(request.result || candidate);
      tx.onabort = () => reject(tx.error);
      db.close();
    };
  });
}

let relayIdentity;

// Only one writable desktop workspace may consume mail for an identity.
let releasePhoneWorkspace;
function relayClaimPhoneWorkspace() {
  if (relayAndroidApp || releasePhoneWorkspace) return Promise.resolve(true);
  if (!navigator.locks) return Promise.resolve(false);
  return new Promise(resolve => {
    navigator.locks.request('vartalap-registered-workspace', { ifAvailable: true }, lock => {
      if (!lock) { resolve(false); return; }
      return new Promise(release => {
        releasePhoneWorkspace = release;
        resolve(true);
      });
    }).catch(() => resolve(false));
  });
}

function relayCachedPhoneSession() {
  if (!relayIdentity) return null;
  const accounts = Object.values(relayStorage.directory().accounts);
  const account = accounts.find(item => item.publicKey === relayIdentity.publicKey && item.devices[item.id]);
  if (account) return {accountId: account.id, deviceId: account.id};
  const previous = relayStorage.session();
  const legacy = relayCurrentAccount(relayStorage.directory(), previous);
  // Previously saved sessions predate the public key binding in this cache.
  return legacy && !legacy.publicKey && accounts.length === 1 ? previous : null;
}

function relayPhoneRequest(operation, args = {}) {
  return relaySupabaseRequest('/rest/v1/rpc/vartalap_phone_request', {
    method: 'POST', body: {operation, account_key: relayIdentity.secret, args}
  });
}

async function relayConnectNumber(registration) {
  const button = onboarding.querySelector('button[type=submit]');
  if (button) button.disabled = true;
  try {
    relayIdentity = await relayPhoneIdentity(Boolean(registration));
    if (!relayIdentity) return relayWelcome();
    if (!await relayClaimPhoneWorkspace()) {
      relayShowOnboarding({
        eyebrow: 'वार्तालाप', title: 'Open one chat window',
        description: navigator.locks ? 'Close the other वार्तालाप tab, then try again.' :
          'Use an up-to-date browser to safely open your chats.',
        content: '<button id="retry-account" class="primary-button" type="button">Try again</button>'
      });
      onboarding.querySelector('#retry-account').onclick = () => relayRun(() => relayConnectNumber(registration));
      return;
    }
    if (!registration && !navigator.onLine) {
      const cached = relayCachedPhoneSession();
      if (cached) return relayStartSession(cached);
    }
    const profile = registration
      ? await relayPhoneRequest('register', {...registration, public_key: relayIdentity.publicKey})
      : await relayPhoneRequest('profile');
    if (profile.public_key !== relayIdentity.publicKey || !relaySupabaseAccountId(profile) ||
        !/^\+[1-9]\d{10,12}$/.test(profile.number)) throw Error('Invalid account');
    const session = await relayStorage.update(directory => {
      const id = relaySupabaseAccountId(profile);
      const account = directory.accounts[id] ||= {id, devices: {}, knownClients: []};
      account.number = profile.number;
      account.username = profile.username;
      account.publicKey = profile.public_key;
      // A shared local identifier keeps reloads and same-origin tabs consistent.
      account.devices[id] = {label: relayLinkedLabel(), signedIn: Date.now()};
      return {accountId: id, deviceId: id};
    });
    relayStartSession(session);
  } catch (error) {
    if (error.code === '23505') return relayWelcome('This number is already registered. Open the original device or browser.');
    if (error.code === '42501' && !registration) return relayWelcome();
    if (!registration && (!error.status || error.status >= 500)) {
      const cached = relayCachedPhoneSession();
      if (cached) return relayStartSession(cached, 'Offline · Showing chats saved on this device');
    }
    if (!relayIdentity) return relayWelcome('Enable storage in this browser to keep your account key.');
    relayShowOnboarding({
      eyebrow: 'ACCOUNT CONNECTION', title: 'Could not reach your account',
      description: 'Check your internet connection and try again.',
      content: '<button id="retry-account" class="primary-button" type="button">Try again</button>'
    });
    onboarding.querySelector('#retry-account').onclick = () => relayRun(() => relayConnectNumber(registration));
  } finally {
    if (button) button.disabled = false;
  }
}

function relayPhoneRoom(connection, room) {
  const group = Boolean(room.name);
  const peer = room.peers[0];
  if (!peer || !/^vphone:[0-9a-f]{64}$/.test(room.route)) throw Error('Invalid chat route');
  const me = relayLiveAccountUuid(connection.session.accountId);
  const topic = (group ? 'group:' : 'direct:') + room.id;
  const key = 'live-' + room.id;
  const previous = state.connectedPeople[key];
  const label = previous?.savedName || peer.number;
  const result = relayRegisterLiveChat({...room, topic}, group, [me, ...room.peers.map(user => user.id)], label);
  if (!result) throw Error('Invalid room');
  if (!group) Object.assign(people[key], {phone: peer.number, savedName: previous?.savedName, phoneContact: true});
  if (!connection.channels.has(key)) relaySubscribePhoneRoom(connection, key, room);
  return result;
}

async function relayRoomKey(peerKey) {
  const raw = Uint8Array.from(peerKey.match(/../g), byte => parseInt(byte, 16));
  const key = await crypto.subtle.importKey('raw', raw, {name: 'ECDH', namedCurve: 'P-256'}, false, []);
  return crypto.subtle.deriveKey({name: 'ECDH', public: key}, relayIdentity.privateKey,
    {name: 'AES-GCM', length: 256}, false, ['encrypt', 'decrypt']);
}

function relayPacketParams(route, sender, recipient, event, iv) {
  const additionalData = new TextEncoder().encode(JSON.stringify([route, sender, recipient, event]));
  return {name: 'AES-GCM', iv, additionalData};
}

function relaySubscribePhoneRoom(connection, key, room) {
  const channel = connection.client.channel(room.route, {config: {private: true, broadcast: {ack: true, self: false}}});
  const peers = new Map();
  const me = relayLiveAccountUuid(connection.session.accountId);
  for (const peer of room.peers) {
    const outbound = {channel, status: 'CONNECTING', route: room.route,
      key: relayRoomKey(peer.public_key).catch(() => null),
      previewKey: relayDerivePushPreviewKey(peer.public_key, room.id, [me, peer.id]).catch(() => null)};
    peers.set(peer.id, {outbound});
  }
  connection.channels.set(key, peers);
  channel.on('broadcast', {event: 'packet'}, ({payload}) => {
    relayReceivePhonePacket(connection, key, payload).catch(() => {});
  });
  channel.subscribe(status => {
    if (!relayIsLiveConnection(connection)) return;
    for (const pair of peers.values()) pair.outbound.status = status;
    relayUpdateLiveStatus();
    if (status === 'SUBSCRIBED') relayFlushLiveQueue(connection);
  });
}

function relayDeliveryRequest(operation, args) {
  return relaySupabaseRequest('/rest/v1/rpc/vartalap_phone_delivery', {
    method: 'POST', body: {operation, account_key: relayIdentity.secret, args}
  });
}

async function relayReceivePhonePacket(connection, key, packet) {
  const me = relayLiveAccountUuid(connection.session.accountId);
  const peer = packet?.from;
  const route = connection.channels.get(key)?.get(peer)?.outbound;
  if (!route || packet.to !== me || !['chat-text', 'chat-receipt', 'call-signal', 'chat-activity'].includes(packet.kind) ||
      typeof packet.data !== 'string' || packet.data.length > 20000 ||
      typeof packet.iv !== 'string' || packet.iv.length !== 16) return;
  const decode = value => Uint8Array.from(atob(value), char => char.charCodeAt(0));
  const params = relayPacketParams(route.route, peer, me, packet.kind, decode(packet.iv));
  const plaintext = await crypto.subtle.decrypt(params, await route.key, decode(packet.data));
  const body = JSON.parse(new TextDecoder().decode(plaintext));
  const id = relayCanonicalLiveId(body?.id);
  if (!id || (packet.id && packet.id !== id) || !relayIsLiveConnection(connection)) return;
  if (packet.kind === 'chat-activity') return receiveChatActivity(connection, key, peer, body);
  if (packet.kind === 'call-signal') return receiveCallSignal(key, peer, body);
  if (packet.kind === 'chat-text' && (state.blocked.includes(key) || relayChatExpiryPending(key))) return;
  const args = {room: key.slice(5), peer, id};
  if (packet.kind === 'chat-receipt') {
    // Older clients only send a live receipt. Retire that envelope here too.
    relayAcceptLiveEvent(connection, key, peer, packet.kind, body);
    await relayDeliveryRequest('settle', args);
    return;
  }
  if (body.reaction !== undefined) {
    if (relayAcceptChatReaction(connection,key,peer,body.reaction)) await relayDeliveryRequest('ack',args);
    return;
  }
  if (relayMessageWasDeleted(key,id,peer)) {
    await relayDeliveryRequest('ack',args);
    return;
  }
  if (body.update !== undefined) {
    if (savePrivateUpdate(key, body)) await relayDeliveryRequest('ack', args);
    return;
  }
  if (body.media?.size && !state.preferences['Auto-download media'] &&
      !state.chats[key]?.messages.some(message => message.liveId === id && message.liveSender === peer)) {
    const media = relayMediaDescriptor(body.media);
    if (!media.size || typeof body.caption !== 'string' || body.caption.length > 2000) return;
    const expires = packet.expires ? Date.parse(packet.expires) : Date.now() + 7 * 86400000;
    if (!(expires > Date.now())) return;
    const pending = connection.pendingAttachments ||= new Map();
    const token = peer + ':' + id;
    const previous = pending.get(token);
    pending.set(token, {key, peer, me, route, body, args, expires, album:media.album, size:media.size});
    if (!previous) relayRefreshLiveView(key, true);
    return;
  }
  const delivery = relayStoreAndAckPhoneMessage(connection, key, peer, me, route, body, args);
  if (body.media?.size > relayPartSize) {
    // A slow multipart transfer must not stall the inbox. The receiver limits
    // parallel downloads and the next poll retries any unacknowledged file.
    delivery.catch(() => {});
    return;
  }
  return delivery;
}

function relayClearPendingAttachments(key) {
  const pending = relayLiveConnection?.pendingAttachments;
  if (!pending) return;
  for (const [token, file] of pending) if (file.key === key) pending.delete(token);
}

function relayPendingFileGroups(connection, key) {
  const pending = connection?.pendingAttachments;
  const groups = new Map();
  if (!pending) return groups;
  const now = Date.now();
  for (const [token, file] of pending) {
    if (file.expires <= now) pending.delete(token);
    else if (file.key === key) {
      const group = file.album ? file.peer + ':' + file.album.id : token;
      if (!groups.has(group)) groups.set(group, []);
      groups.get(group).push([token,file]);
    }
  }
  return groups;
}

function relayPendingFileRows(key) {
  if (!relayPhoneRegistration || state.blocked.includes(key)) return '';
  const connection = relayLiveConnection;
  return [...relayPendingFileGroups(connection,key)].map(([group, entries]) => {
    const [token,file] = entries[0];
    const busy = connection.pendingDownloads?.has(group);
    const label = file.album && entries.length > 1 ? `${entries.length} media items` : relayChatPreviewText({media:file.body.media,text:'Attachment'});
    const size = relayMediaSizeLabel(entries.reduce((bytes, [,item]) => bytes + item.size, 0));
    const sizeId = 'download-size-' + escapeHtml(token);
    return `<article class="message pending-media"><p>${escapeHtml(label)}</p>
      <div class="pending-media-controls">
        <button type="button" class="text-button" data-action="download-pending-file" data-value="${escapeHtml(token)}"
          ${size ? `aria-describedby="${sizeId}"` : ''} ${busy ? 'disabled' : ''}>${busy ? 'Downloading…' : file.album ? 'Download album' : 'Download attachment'}</button>
        ${size ? `<span class="media-size" id="${sizeId}">${size}</span>` : ''}
      </div>
    </article>`;
  }).join('');
}

actions['download-pending-file'] = async token => {
  const connection = relayLiveConnection;
  const file = connection?.pendingAttachments?.get(token);
  if (!file || file.key !== state.chat || !relayIsLiveConnection(connection) ||
      state.blocked.includes(file.key) || chatIsLocked(file.key) || file.expires <= Date.now()) return;
  const group = file.album ? file.peer + ':' + file.album.id : token;
  const entries = relayPendingFileGroups(connection,file.key).get(group);
  const downloading = connection.pendingDownloads ||= new Set();
  if (!entries?.length || downloading.has(group)) return;
  downloading.add(group);
  relayRefreshLiveView(file.key);
  try {
    for (const [id,item] of entries) {
      if (!relayIsLiveConnection(connection) || state.blocked.includes(file.key) || chatIsLocked(file.key)) break;
      if (!connection.pendingAttachments.has(id) || item.expires <= Date.now()) continue;
      await relayStoreAndAckPhoneMessage(connection, item.key, item.peer, item.me, item.route, item.body, item.args);
    }
    if (entries.some(([id]) => connection.pendingAttachments.has(id))) announce('Some attachments are still available to download.');
  } catch { announce('The download was interrupted. Try again.'); }
  finally {
    downloading.delete(group);
    if (relayIsLiveConnection(connection)) relayRefreshLiveView(file.key,true);
  }
};

async function relayStoreAndAckPhoneMessage(connection, key, peer, me, route, body, args) {
  const {id} = args;
  // A failed local write must leave the envelope available for another attempt.
  if (!await relayAcceptPhoneMessage(connection, key, peer, me, route, body) || !relayIsLiveConnection(connection)) return;
  if (connection.pendingAttachments?.delete(peer + ':' + id)) relayRefreshLiveView(key, true);
  const acknowledgement = await relayDeliveryRequest('ack', args);
  if (!relayIsLiveConnection(connection)) return;
  if (acknowledgement.status === 'delivered') {
    const message = state.chats[key]?.messages.find(item => item.liveId === id && item.liveSender === peer);
    if (message && !message.readUntil) {
      message.readUntil = Date.now() + 7 * 86400000;
      saveDemo(true);
    }
  }
  relayTransmitLive(connection, key, peer, 'chat-receipt', {id});
  relayFlushReadReceipts(connection);
}

async function relaySendPhonePacket(connection, key, route, to, kind, body) {
  const from = relayLiveAccountUuid(connection.session.accountId);
  if (kind === 'chat-text' && body.update === undefined && body.reaction === undefined) {
    const message = state.chats[key]?.messages.find(item => item.sent && item.liveId === body.id);
    if (!message?.delivery.waiting.includes(to)) return;
    if (message.media) {
      const media = await relayUploadMedia(connection, key, route, from, to, message);
      if (!media || !relayIsLiveConnection(connection)) return;
      // Old text-only clients must not acknowledge a file they did not save.
      body = {id:body.id, caption:body.text, media};
    }
  }
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const params = relayPacketParams(route.route, from, to, kind, iv);
  const bytes = new TextEncoder().encode(JSON.stringify(body));
  const sealed = await crypto.subtle.encrypt(params, await route.key, bytes);
  if (!relayIsLiveConnection(connection)) return;
  const encode = data => btoa(String.fromCharCode(...new Uint8Array(data)));
  const payload = {from, to, kind, iv: encode(iv), data: encode(sealed)};
  if (kind === 'chat-text' && body.reaction !== undefined) {
    const response = await relayDeliveryRequest('put', {room:key.slice(5),peer:to,id:body.id,
      iv:payload.iv,data:payload.data,until:body.deadline});
    if (response.status === 'delivered' || response.status === 'unavailable' || response.status === 'expired') return true;
    if (response.status !== 'sent') return false;
  } else if (kind === 'chat-text' && body.update !== undefined) {
    const response = await relayDeliveryRequest('put', {room:key.slice(5), peer:to, id:body.id,
      iv:payload.iv, data:payload.data, until:body.postedAt + 86400000});
    if (response.status !== 'sent') return response.status === 'delivered';
  } else if (kind === 'chat-text') {
    const message = state.chats[key]?.messages.find(item => item.sent && item.liveId === body.id);
    if (!message?.delivery.waiting.includes(to)) return;
    message.delivery.deadline ||= Math.min(message.expiresAt || Infinity, Date.now() + 7 * 86400000);
    const preview = await relayEncryptPushPreview(route, key.slice(5), from, message);
    if (!relayIsLiveConnection(connection)) return;
    const response = await relayDeliveryRequest('put', {
      room: key.slice(5), peer: to, id: body.id, iv: payload.iv, data: payload.data,
      until: message.delivery.deadline, preview
    });
    if (!relayIsLiveConnection(connection)) return;
    if (response.status === 'delivered') {
      relayAcceptLiveEvent(connection, key, to, 'chat-receipt', body);
      return;
    }
    if (response.status !== 'sent') {
      if (response.status === 'unavailable') relayExpireRecipient(connection, key, to, message);
      if (response.status === 'full') announce('Delivery queue full. Your messages are waiting on this device.');
      return;
    }
    const submitted = message.delivery.submitted ||= [];
    if (!submitted.includes(to)) submitted.push(to);
    connection.retry.delete(body.id + ':' + to);
    saveDemo(true);
    relayRefreshLiveView(key);
  }
  if (route.status === 'SUBSCRIBED') {
    // Once stored, a missed live broadcast is recovered by polling the inbox.
    const result = await route.channel.send({type: 'broadcast', event: 'packet', payload}).catch(() => 'error');
    if (kind === 'call-signal' && result !== 'ok') throw Error('Call signalling unavailable');
  }
  return true;
}

// Only messages visible inside a deliberately opened chat qualify as read.
let relayOpenedRoom = null;
let relayReadObserver;
function relayObserveReadMessages() {
  relayReadObserver?.disconnect();
  const key = state.chat;
  const scroll = detail.querySelector('.message-scroll');
  if (!scroll || key !== relayOpenedRoom || !state.preferences['Read receipts'] ||
      (isPhoneLayout() && !state.mobileDetail) || document.hidden || !document.hasFocus()) return;
  relayReadObserver = new IntersectionObserver(entries => {
    if (document.hidden || !document.hasFocus() || dialog.open || state.tab !== 'chats' ||
        state.chat !== key || !scroll.isConnected || !state.preferences['Read receipts']) return;
    relayMarkVisibleMessages(entries.filter(entry => entry.isIntersecting && entry.intersectionRect.height)
      .map(entry => state.chats[key]?.messages[Number(entry.target.dataset.message)]));
  }, {root: scroll});
  for (const row of scroll.querySelectorAll('.message:not(.sent)')) relayReadObserver.observe(row);
}

function relayMarkVisibleMessages(messages) {
  if (!relayPhoneRegistration || document.hidden || !document.hasFocus() ||
      !state.preferences['Read receipts']) return;
  let changed = false;
  for (const message of messages) {
    if (!message?.liveSender || message.readPending || message.readSent) continue;
    message.readPending = true;
    changed = true;
  }
  if (changed) {
    saveDemo(true);
    relayFlushReadReceipts(relayLiveConnection);
  }
}

async function relayFlushReadReceipts(connection) {
  if (!relayIsLiveConnection(connection) || connection.reading || !state.preferences['Read receipts']) return;
  connection.reading = true;
  try {
    const pending = new Map();
    for (const chat of Object.values(state.chats)) {
      for (const message of chat.messages) {
        if (!message.readPending || !message.liveSender || !(message.readUntil > Date.now())) continue;
        if (!pending.has(message.liveSender)) pending.set(message.liveSender, []);
        pending.get(message.liveSender).push(message);
      }
    }
    for (const [peer, messages] of pending) {
      for (let start = 0; start < messages.length; start += 400) {
        const batch = messages.slice(start, start + 400);
        const result = await relayDeliveryRequest('read', {peer, ids: batch.map(item => item.liveId)});
        if (!relayIsLiveConnection(connection)) return;
        const read = new Set(result.read);
        for (const message of batch) {
          if (!read.has(message.liveId)) continue;
          delete message.readPending;
          message.readSent = true;
        }
        if (read.size) saveDemo(true);
      }
    }
  } catch {
    // The local read marker survives reconnects and failed acknowledgements.
  } finally {
    connection.reading = false;
  }
}

async function relayPollPhoneMail(connection) {
  const waiting = new Map();
  for (const [key, chat] of Object.entries(state.chats)) {
    for (const message of chat.messages) {
      if (message.sent && message.delivery && message.delivery.read?.length !== message.delivery.total &&
          (!message.delivery.deadline || message.delivery.deadline + 7 * 86400000 > Date.now())) {
        waiting.set(message.liveId, {key, message});
      }
    }
  }
  const ids = [...waiting.keys()];
  const start = connection.receiptOffset < ids.length ? connection.receiptOffset : 0;
  const result = await relayDeliveryRequest('poll', {ids: ids.slice(start, start + 400), after: connection.after || 0});
  if (!relayIsLiveConnection(connection)) return;
  connection.receiptOffset = start + 400;
  connection.after = result.inbox.length === 50 ? result.inbox.at(-1).seq : 0;
  const changed = new Set();
  for (const receipt of result.receipts) {
    const entry = waiting.get(receipt.id);
    if (!entry || !state.chats[entry.key]?.liveMembers?.includes(receipt.peer)) continue;
    const delivery = entry.message.delivery;
    if (delivery.waiting.includes(receipt.peer)) {
      delivery.waiting = delivery.waiting.filter(peer => peer !== receipt.peer);
      connection.retry.delete(receipt.id + ':' + receipt.peer);
      changed.add(entry.key);
    }
    if (receipt.read && !delivery.read?.includes(receipt.peer)) {
      (delivery.read ||= []).push(receipt.peer);
      changed.add(entry.key);
    }
  }
  if (changed.size) {
    saveDemo(true);
    if (changed.has(state.chat)) relayRefreshLiveView(state.chat);
  }
  const me = relayLiveAccountUuid(connection.session.accountId);
  for (const packet of result.inbox) {
    if (!relayIsLiveConnection(connection)) return;
    const key = 'live-' + packet.room;
    try {
      await relayReceivePhonePacket(connection, key, {...packet, to: me, kind: 'chat-text'});
    } catch {
      // A malformed envelope cannot prevent other senders from delivering.
    }
  }
  relayFlushReadReceipts(connection);
}

window.addEventListener('focus', () => {
  if (relayPhoneRegistration) relayObserveReadMessages();
});
document.addEventListener('visibilitychange', () => {
  if (relayPhoneRegistration && !document.hidden) relayObserveReadMessages();
});
dialog.addEventListener('close', () => {
  if (relayPhoneRegistration) relayObserveReadMessages();
});
window.addEventListener('offline', () => {
  if (relayPhoneRegistration) relayUpdateLiveStatus();
});
window.addEventListener('online', () => {
  if (relayPhoneRegistration && relayLiveConnection) {
    relayLiveConnection.retry.clear();
    relaySyncLiveChats();
  }
});

async function relaySyncPhoneRooms(connection) {
  const blockRevision = connection.blockRevision;
  const response = await relayPhoneRequest('sync', {shared_timer:true});
  if (!relayIsLiveConnection(connection)) return;
  const {rooms, blocked_rooms} = response;
  let changed = relayApplySharedChatTimers(connection, response);
  for (const room of rooms) {
    if (connection.retiredChats?.has('live-' + room.id)) continue;
    const result = relayPhoneRoom(connection, room);
    if (result.updated) changed = true;
  }
  changed = relayApplySharedChatTimers(connection, response) || changed;
  if (blocked_rooms && !connection.changingBlock && connection.blockRevision === blockRevision) {
    const blocked = new Set(blocked_rooms.map(room => 'live-' + room));
    // Transfer blocks from earlier clients, which only stored them locally.
    if (!connection.checkedBlockState) {
      for (const key of state.blocked) {
        if (blocked.has(key) || !state.chats[key]?.liveTopic || people[key]?.group) continue;
        if (!relayIsLiveConnection(connection) || connection.blockRevision !== blockRevision) return;
        await relayPhoneRequest('block', {room:key.slice(5)});
      }
      if (!relayIsLiveConnection(connection) || connection.blockRevision !== blockRevision) return;
      connection.checkedBlockState = true;
    }
    for (const key of blocked) {
      if (!state.blocked.includes(key)) {
        state.blocked.push(key);
        relayClearPendingAttachments(key);
        clearPeerProfilePhoto(key);
        changed = true;
      }
    }
  }
  connection.ready = true;
  if (changed) {
    saveDemo();
    render({scrollToEnd:false});
  }
  relayUpdateLiveStatus();
  relayRefreshPhonePresence(connection);
  refreshVisiblePeerPhotos();
  relaySyncAccountSettings(connection);
  relayFlushLiveQueue(connection);
  flushChatReactions(connection);
  flushPrivateUpdates(connection);
  await relayPollPhoneMail(connection);
}

function relayPhoneChatForm(group) {
  const fields = group
    ? '<label class="field-label">Group name<input class="text-field" name="name" maxlength="80" required></label><label class="field-label">Member phone numbers<textarea class="text-field" name="numbers" rows="3" required placeholder="One number per line"></textarea></label>'
    : '<label class="field-label">Phone number<input class="text-field" type="tel" name="numbers" placeholder="10 digits or full international number" required></label>';
  showDialog(group ? 'New group' : 'New chat', `<form class="auth-form" id="phone-room-form">
    ${fields}<p class="form-feedback" role="alert"></p>
    <button class="primary-button" type="submit">${group ? 'Create group' : 'Open chat'}</button>
    </form>${group ? '' : '<button type="button" class="text-button" data-action="new-group">New group</button><div id="phone-contact-list"></div>'}`);
  if (relayAndroidApp && !group) relayShowPhoneContacts();
}

formActions['phone-room-form'] = form => {
  const fields = new FormData(form);
  const numbers = fields.get('numbers').split(/[\n,]+/).filter(value => value.trim()).map(relaySearchPhoneNumber);
  return relayOpenPhoneRoom(numbers, fields.get('name'), form);
};

async function relayOpenPhoneRoom(numbers, name = null, form = null, savedName = '') {
  const connection = relayLiveConnection;
  const feedback = message => {
    if (form?.isConnected) form.querySelector('.form-feedback').textContent = message;
    else if (!form) announce(message);
  };
  if (!numbers.length || numbers.some(number => !number || number === relayActiveAccount()?.number))
    return feedback('Enter another person’s 10-digit number.');
  if (name !== null && !name.trim()) return feedback('Enter a group name.');
  if (!relayIsLiveConnection(connection) || !connection.client) return feedback('Chat is connecting. Try again shortly.');
  const button = form?.querySelector('button[type=submit]');
  if (button) button.disabled = true;
  const search = state.search;
  try {
    const result = await relayPhoneRequest(name === null ? 'direct' : 'group', {numbers, name});
    if (!relayIsLiveConnection(connection) || (form ? !form.isConnected || !dialog.open : state.search !== search)) return;
    if (result.error === 'not_registered') return feedback('Number not registered on वार्तालाप.');
    if (result.error === 'slow_down') return feedback('Too many searches. Try again in a minute.');
    relayApplySharedChatTimers(connection, result);
    const {key} = relayPhoneRoom(connection, result.rooms[0]);
    relayApplySharedChatTimers(connection, result);
    if (savedName && !people[key].group && people[key].phone === numbers[0]) {
      Object.assign(people[key], {savedName, name: savedName});
    }
    connection.ready = true;
    saveDemo();
    actions['pick-chat'](key);
  } catch {
    feedback('Could not open this chat. Check the number and your connection.');
  } finally {
    if (button) button.disabled = false;
  }
}
