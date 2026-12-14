'use strict';

const relayPreviewEncoder = new TextEncoder();
const relayPreviewBase64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)));

async function relayDerivePushPreviewKey(publicKey, room, participants) {
  const raw = Uint8Array.from(publicKey.match(/../g), byte => parseInt(byte, 16));
  const peerKey = await crypto.subtle.importKey('raw', raw, {name:'ECDH', namedCurve:'P-256'}, false, []);
  const shared = await crypto.subtle.deriveKey({name:'ECDH', public:peerKey}, relayIdentity.privateKey,
    {name:'HMAC', hash:'SHA-256', length:256}, false, ['sign']);
  return crypto.subtle.sign('HMAC', shared,
    relayPreviewEncoder.encode(['vartalap-push-v1', room, ...[...participants].sort()].join(':')));
}

async function relayEncryptPushPreview(route, room, sender, message) {
  try {
    const raw = await route.previewKey;
    if (!raw) return;
    const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt']);
    const name = [...(relayDisplayProfileName().trim() || state.profile.name || '')].slice(0, 45).join('');
    const text = [...relayChatPreviewText(message)].slice(0, 220).join('');
    if (!text) return;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const aad = relayPreviewEncoder.encode([room, sender, message.liveId].join(':'));
    const data = await crypto.subtle.encrypt({name:'AES-GCM', iv, additionalData:aad}, key,
      relayPreviewEncoder.encode(JSON.stringify({name,text})));
    return {iv:relayPreviewBase64(iv), data:relayPreviewBase64(data)};
  } catch {
    // An optional preview cannot delay or prevent ordinary message delivery.
  }
}

async function relayCachePushPreviews(connection) {
  const bridge = window.RelayPushPreviews;
  const registration = bridge && relaySavedAndroidPush();
  if (!registration || registration.account !== connection.session.accountId) return;
  const records = [];
  for (const [key, peers] of connection.channels) {
    if (state.blocked.includes(key) || chatIsLocked(key) || state.chats[key]?.lock) continue;
    for (const [peer, pair] of peers) {
      if (!state.chats[key]?.liveMembers?.includes(peer)) continue;
      records.push([key, peer, pair.outbound.previewKey]);
    }
  }
  const values = await Promise.all(records.map(async ([key, peer, promise]) => {
    const raw = await promise;
    return raw && !state.blocked.includes(key) && !state.chats[key]?.lock && !chatIsLocked(key)
      ? [key.slice(5) + ':' + peer, relayPreviewBase64(raw)] : null;
  }));
  if (!relayIsLiveConnection(connection) || relaySavedAndroidPush()?.scope !== registration.scope) return;
  const payload = JSON.stringify({scope:registration.scope, routes:Object.fromEntries(values.filter(Boolean))});
  if (connection.pushPreviewSnapshot === payload) return;
  connection.pushPreviewSnapshot = payload;
  bridge.postMessage(payload);
}
