'use strict';

const typingLifetime = 6000;

function presenceChatOpen() {
  return state.tab === 'chats' && (!isPhoneLayout() || state.mobileDetail) ? state.chat : null;
}

function relayPresenceSharing() {
  return relayPhoneRegistration && Boolean(state.preferences['Show online status']);
}

function relayTypingActive(key, connection = relayLiveConnection) {
  if (!relayPresenceSharing() || !relayIsLiveConnection(connection) || !navigator.onLine ||
      state.blocked.includes(key) || chatIsLocked(key)) return false;
  const chat = state.chats[key];
  return Boolean(chat?.liveMembers?.some(peer =>
    (connection.typingPeers?.get(key + ':' + peer)?.until || 0) > Date.now()));
}

function relayPresenceLabel(key) {
  if (relayTypingActive(key)) return 'Typing…';
  if (people[key]?.group) return 'Group chat';
  if (!relayPresenceSharing() || presenceChatOpen() !== key || state.blocked.includes(key) || chatIsLocked(key)) return '';
  const presence = relayLiveConnection?.phonePresence;
  if (!presence?.peer || presence.key !== key) return '';
  if (navigator.onLine && presence.onlineUntil > Date.now()) return 'Online';
  const last = new Date(presence.peer.last_seen);
  if (!Number.isFinite(last.getTime())) return '';
  const now = new Date();
  const time = last.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'});
  if (last.toDateString() === now.toDateString()) return 'Last seen ' + time;
  const date = last.toLocaleDateString(undefined,{month:'short',day:'numeric',
    ...(last.getFullYear() === now.getFullYear() ? {} : {year:'numeric'})});
  return `Last seen ${date}, ${time}`;
}

function typingPreview(key) {
  if (!relayPhoneRegistration || !state.chats[key]?.liveTopic || state.chats[key].lock) return '';
  return `<span class="chat-typing-preview" data-typing-chat="${escapeHtml(key)}"${relayTypingActive(key) ? '' : ' hidden'}>Typing…</span>`;
}

function relayRenderPhonePresence() {
  for (const element of detail.querySelectorAll('[data-contact-presence]')) {
    const label = relayPresenceLabel(element.dataset.contactPresence);
    if (element.textContent !== label) element.textContent = label;
    element.classList.toggle('online', label === 'Online' || label === 'Typing…');
  }
  for (const element of sidebar.querySelectorAll('[data-typing-chat]')) {
    element.hidden = !relayTypingActive(element.dataset.typingChat);
  }
}

function phonePresenceRequest(operation, room = null) {
  return relaySupabaseRequest('/rest/v1/rpc/vartalap_phone_presence', {
    method:'POST', keepalive:operation === 'pause', body:{operation, account_key:relayIdentity.secret,
      room, sharing:relayPresenceSharing()}
  });
}

async function relayRefreshPhonePresence(connection = relayLiveConnection, force = false) {
  if (!relayPhoneRegistration || !relayIdentity || !relayIsLiveConnection(connection) ||
      document.hidden || !navigator.onLine) return;
  if (connection.presenceLoading) {
    if (force) connection.presenceRefresh = true;
    return;
  }
  const key = presenceChatOpen();
  const direct = state.chats[key]?.liveTopic?.startsWith('direct:') && !state.blocked.includes(key) && !chatIsLocked(key);
  const room = direct ? relayCanonicalLiveId(key.slice(5)) : null;
  if (!force && connection.presenceRoom === room && connection.presenceNext > Date.now()) return;
  connection.presenceRoom = room;
  connection.presenceNext = Date.now() + (room ? 4500 : 15000);
  connection.presenceLoading = true;
  try {
    const {peer} = await phonePresenceRequest('heartbeat',room);
    if (!relayIsLiveConnection(connection) || document.hidden) return;
    if (room && key === presenceChatOpen()) {
      const previous = connection.phonePresence?.key === key ? connection.phonePresence : null;
      const onlineFor = Number(peer?.online_for_ms) || 0;
      connection.phonePresence = {key,peer,onlineUntil:Date.now()+Math.min(40000,Math.max(0,onlineFor))};
      if (previous?.peer && !peer) {
        for (const member of state.chats[key]?.liveMembers || []) connection.typingPeers?.delete(key + ':' + member);
      }
    }
    relayRenderPhonePresence();
    relayScheduleActivityRefresh(connection);
  } catch { /* Expire the previous status if the network is unavailable. */ }
  finally {
    connection.presenceLoading = false;
    if (connection.presenceRefresh) {
      connection.presenceRefresh = false;
      relayRefreshPhonePresence(connection,true);
    }
  }
}

function relayScheduleActivityRefresh(connection) {
  clearTimeout(connection.activityTimer);
  if (!relayIsLiveConnection(connection)) return;
  const now = Date.now();
  const expirations = [...(connection.typingPeers?.values() || [])].map(item => item.until);
  expirations.push(connection.phonePresence?.onlineUntil);
  const next = Math.min(...expirations.filter(expiry => expiry > now));
  if (Number.isFinite(next)) connection.activityTimer = setTimeout(() => {
    if (!relayIsLiveConnection(connection)) return;
    for (const [token,item] of connection.typingPeers || []) if (item.at < Date.now() - 60000) connection.typingPeers.delete(token);
    relayRenderPhonePresence();
    relayScheduleActivityRefresh(connection);
  }, next-now+10);
}

function relaySendChatActivity(connection, key, type, active) {
  if (!relayIsLiveConnection(connection) || state.blocked.includes(key)) return;
  const peers = state.chats[key]?.liveMembers || [];
  const payload = {id:crypto.randomUUID(),type,active,at:Date.now()};
  for (const peer of peers) {
    const outbound = connection.channels.get(key)?.get(peer)?.outbound;
    if (outbound?.status === 'SUBSCRIBED') {
      relaySendPhonePacket(connection,key,outbound,peer,'chat-activity',payload).catch(() => {});
    }
  }
}

function receiveChatActivity(connection, key, peer, body) {
  if (!state.chats[key]?.liveMembers?.includes(peer) || state.blocked.includes(key) ||
      !Number.isFinite(body.at) || Math.abs(Date.now()-body.at) > 60000) return;
  if (body.type === 'photo') {
    if (!people[key]?.group) relayInvalidatePeerProfilePhoto(key);
    return;
  }
  if (body.type !== 'typing' || typeof body.active !== 'boolean' || !relayPresenceSharing()) return;
  const entries = connection.typingPeers ||= new Map();
  const token = key + ':' + peer;
  const old = entries.get(token);
  if (old?.at > body.at || (old?.at === body.at && old.until === 0)) return;
  for (const [entry,item] of entries) {
    if (item.at < Date.now() - 60000) entries.delete(entry);
  }
  entries.set(token,{at:body.at,until:body.active ? Date.now()+typingLifetime : 0});
  relayRenderPhonePresence();
  relayScheduleActivityRefresh(connection);
}

function relayStopTyping(connection = relayLiveConnection) {
  const typing = connection?.typingOut;
  if (!typing) return;
  connection.typingOut = null;
  clearTimeout(typing.timer);
  relaySendChatActivity(connection,typing.key,'typing',false);
}

function resetPhoneActivity(connection) {
  clearTimeout(connection.activityTimer);
  clearTimeout(connection.typingOut?.timer);
}

document.addEventListener('input', event => {
  if (!event.isTrusted || event.target.id !== 'message' || !relayPresenceSharing() || document.hidden) return;
  const key = presenceChatOpen();
  const connection = relayLiveConnection;
  if (!relayIsLiveConnection(connection) || !key || chatIsLocked(key) || state.blocked.includes(key) ||
      !state.chats[key]?.liveTopic) return;
  if (!event.target.value.trim()) return relayStopTyping(connection);
  if (connection.typingOut && connection.typingOut.key !== key) relayStopTyping(connection);
  const typing = connection.typingOut ||= {key, sentAt:0};
  const now = Date.now();
  if (now-typing.sentAt >= 2000) {
    relaySendChatActivity(connection,key,'typing',true);
    typing.sentAt = now;
  }
  clearTimeout(typing.timer);
  typing.timer = setTimeout(() => {
    if (connection.typingOut === typing) relayStopTyping(connection);
  }, 4200);
});
document.addEventListener('submit', event => {
  if (event.target.id === 'message-form') relayStopTyping();
});

document.addEventListener('visibilitychange', () => {
  if (!relayPhoneRegistration || !relayIdentity || !relayIsLiveConnection(relayLiveConnection)) return;
  if (document.hidden) {
    relayStopTyping();
    if (navigator.onLine) phonePresenceRequest('pause').catch(() => {});
  } else relayRefreshPhonePresence(relayLiveConnection,true);
});
window.addEventListener('offline', relayRenderPhonePresence);
window.addEventListener('online', () => relayRefreshPhonePresence(relayLiveConnection,true));
