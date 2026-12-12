'use strict';

const relayLiveUuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
let relayLiveConnection;
let relaySupabaseLibrary;

function relayLoadSupabaseClient() {
  if (window.supabase?.createClient) return Promise.resolve(window.supabase);
  relaySupabaseLibrary ||= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'assets/vendor/supabase-2.120.0.js';
    script.onload = () => window.supabase?.createClient ? resolve(window.supabase) : reject(Error('Supabase client unavailable'));
    script.onerror = () => reject(Error('Supabase client unavailable'));
    document.head.append(script);
  }).catch(error => {
    relaySupabaseLibrary = null;
    throw error;
  });
  return relaySupabaseLibrary;
}

function relayIsLiveConnection(connection) {
  return !!connection && relayLiveConnection === connection && relaySession === connection.session &&
    (relayPhoneRegistration || connection.session.expiresAt > Date.now());
}

function relayStopLiveChats() {
  const connection = relayLiveConnection;
  relayLiveConnection = null;
  endDirectCall(undefined, false);
  if (!connection) return;
  clearInterval(connection.timer);
  resetPhoneActivity(connection);
  connection.client?.removeAllChannels().catch(() => {});
}

async function relayStartLiveChats(session) {
  relayStopLiveChats();
  const connection = {session, channels: new Map(), retry: new Map()};
  relayLiveConnection = connection;
  try {
    const library = await relayLoadSupabaseClient();
    if (!relayIsLiveConnection(connection)) return;
    const client = library.createClient(relaySupabaseOrigin, relaySupabasePublishableKey, relayPhoneRegistration ? {
      auth: {persistSession: false, autoRefreshToken: false, detectSessionInUrl: false}
    } : {
      accessToken: async () => session.accessToken
    });
    connection.client = client;
    if (!relayPhoneRegistration) await client.realtime.setAuth(session.accessToken);
    if (!relayIsLiveConnection(connection)) return;
    await relaySyncLiveChats(connection, true);
    if (!relayIsLiveConnection(connection)) return;
    connection.timer = setInterval(() => {
      if (!document.hidden) relaySyncLiveChats(connection);
    }, 5000);
  } catch {
    if (relayIsLiveConnection(connection)) announce('Live chat could not connect.');
  }
}

function relayCanonicalLiveId(id) {
  if (typeof id !== 'string' || !relayLiveUuid.test(id)) return null;
  return id.toLowerCase();
}

function relayLiveAccountUuid(id) {
  return id.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
}

function relayRegisterLiveChat(conversation, group, members, label = '') {
  const {id, topic} = conversation;
  if (!relayCanonicalLiveId(id) || topic !== `${group ? 'group' : 'direct'}:${id}`) return null;
  const key = 'live-' + id;
  const oldPerson = state.connectedPeople[key];
  const name = group ? conversation.name : label || oldPerson?.name || 'Direct chat';
  const chat = state.chats[key] ||= {messages: [], updated: Date.parse(conversation.created_at) || Date.now()};
  const participants = [...new Set(members.map(relayCanonicalLiveId).filter(Boolean))].sort();
  const me = relayLiveAccountUuid(relaySession.accountId);
  const peers = participants.includes(me) ? participants.filter(user => user !== me) : [];
  const updated = oldPerson?.name !== name || chat.liveMembers?.join(',') !== peers.join(',');
  people[key] = state.connectedPeople[key] = {name, group, members: [], color: group ? '#e5e3f8' : '#d7f1e8'};
  chat.liveTopic = topic;
  chat.liveMembers = peers;
  return {key, updated};
}

function relayRefreshLiveView(key, receiving = false) {
  updateUnreadBadge();
  if (state.tab === 'chats' && state.chat === key && (!isPhoneLayout() || state.mobileDetail)) {
    const scroll = detail.querySelector('.message-scroll');
    const atBottom = receiving && (!scroll || scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight < 24);
    render({scrollToEnd: atBottom});
  } else {
    relayScheduleExpiry();
    if (sidebar.dataset.tab === 'chats') renderSidebar();
  }
}

function relayAcceptLiveEvent(connection, key, peer, event, payload, media) {
  if (!relayIsLiveConnection(connection) || state.blocked.includes(key)) return;
  const chat = state.chats[key];
  const id = relayCanonicalLiveId(payload?.id);
  if (!id || !chat?.liveMembers?.includes(peer)) return;
  if (event === 'chat-receipt') {
    const message = chat.messages.find(item => item.sent && item.liveId === id && item.delivery?.waiting.includes(peer));
    if (!message) return;
    const waiting = message.delivery.waiting;
    message.delivery.waiting = waiting.filter(user => user !== peer);
    if (!saveDemo(true)) {
      message.delivery.waiting = waiting;
      return;
    }
    connection.retry.delete(id + ':' + peer);
    relayRefreshLiveView(key);
    return;
  }
  if (typeof payload.text !== 'string' || payload.text.length > 2000 || !payload.text.trim()) return;
  const existing = chat.messages.some(item => !item.sent && item.liveId === id && item.liveSender === peer);
  if (!existing) {
    const unread = chatIsLocked(key) || state.tab !== 'chats' || state.chat !== key || (isPhoneLayout() && !state.mobileDetail);
    if (!appendChatMessage(key, payload.text.trim(), {liveId: id, liveSender: peer, sent: false, media}, {durable: true, unread})) return;
    relayRefreshLiveView(key, true);
  }
  // A replay gets another receipt even when the original receipt was lost.
  if (!relayPhoneRegistration) relayTransmitLive(connection, key, peer, 'chat-receipt', {id});
  return true;
}

function relayTransmitLive(connection, key, peer, event, payload, file = false) {
  const route = connection.channels.get(key)?.get(peer)?.outbound;
  if (!relayIsLiveConnection(connection) || !route) return false;
  if (route.status !== 'SUBSCRIBED' && !(relayPhoneRegistration && event === 'chat-text')) return false;
  if (relayPhoneRegistration) {
    const transfers = connection.sending ||= new Set();
    const token = event + ':' + payload.id + ':' + peer;
    if (transfers.has(token)) return false;
    // Finish a recipient's attachment before staging the next one. Otherwise a
    // large group can consume the entire quota with only partial uploads.
    if (file && (connection.uploading || connection.fileRetryAt > Date.now())) return false;
    if (file) connection.uploading = true;
    transfers.add(token);
    relaySendPhonePacket(connection, key, route, peer, event, payload).catch(() => {
      if (relayIsLiveConnection(connection)) announce('Message could not be sent. Retrying…');
    }).finally(() => {
      transfers.delete(token);
      if (file) {
        connection.uploading = false;
        relayFlushLiveQueue(connection);
      }
    });
  } else {
    route.channel.send({type: 'broadcast', event, payload}).catch(() => {});
  }
  return true;
}

function relayReconcileLiveRoutes(connection, key, chat) {
  const pairs = connection.channels.get(key) || new Map();
  connection.channels.set(key, pairs);
  for (const [peer, pair] of pairs) {
    if (chat.liveMembers.includes(peer)) continue;
    pairs.delete(peer);
    connection.client.removeChannel(pair.inbound.channel).catch(() => {});
    connection.client.removeChannel(pair.outbound.channel).catch(() => {});
  }
  const me = relayLiveAccountUuid(connection.session.accountId);
  for (const peer of chat.liveMembers) {
    if (pairs.has(peer)) continue;
    const route = (sender, receiver) => ({
      channel: connection.client.channel(`vchat:${chat.liveTopic}:${sender}:${receiver}`, {
        config: {private: true, broadcast: {ack: true, self: false}}
      }),
      status: 'CONNECTING'
    });
    const pair = {outbound: route(me, peer), inbound: route(peer, me)};
    pairs.set(peer, pair);
    for (const event of ['chat-text', 'chat-receipt']) {
      pair.inbound.channel.on('broadcast', {event}, ({payload}) => relayAcceptLiveEvent(connection, key, peer, event, payload));
    }
    for (const entry of [pair.outbound, pair.inbound]) {
      entry.channel.subscribe(status => {
        if (!relayIsLiveConnection(connection)) return;
        entry.status = status;
        relayUpdateLiveStatus();
        if (status === 'SUBSCRIBED') relayFlushLiveQueue(connection);
      });
    }
  }
}

function relayFlushLiveQueue(connection = relayLiveConnection) {
  if (!relayIsLiveConnection(connection) || !connection.ready) return;
  const now = Date.now();
  for (const [key, retry] of connection.retry) {
    if (retry.next < now - 60000) connection.retry.delete(key);
  }
  let budget = 12;
  for (const [key, chat] of Object.entries(state.chats)) {
    if (!chat.liveTopic || state.blocked.includes(key) || relayChatExpiryPending(key)) continue;
    for (const message of chat.messages) {
      if (!message.sent || !message.delivery || (message.expiresAt && message.expiresAt <= now)) continue;
      if (relayPhoneRegistration && message.delivery.deadline <= now) continue;
      for (const peer of message.delivery.waiting) {
        if (message.delivery.unavailable?.includes(peer)) continue;
        if (relayPhoneRegistration && message.delivery.submitted?.includes(peer)) continue;
        if (!chat.liveMembers?.includes(peer)) continue;
        const attemptId = message.liveId + ':' + peer;
        const retry = connection.retry.get(attemptId);
        if (retry?.next > now) continue;
        if (!relayTransmitLive(connection, key, peer, 'chat-text',
            {id: message.liveId, text: message.text}, Boolean(message.media?.key))) continue;
        const delay = Math.min((retry?.delay || 2500) * 2, 30000);
        connection.retry.set(attemptId, {next: now + delay, delay});
        if (!--budget) return;
      }
    }
  }
}

async function relaySyncLiveChats(connection = relayLiveConnection, reportError = false) {
  if (!relayIsLiveConnection(connection) || !connection.client || connection.syncing) return;
  connection.syncing = true;
  try {
    if (relayPhoneRegistration) return await relaySyncPhoneRooms(connection);
    const client = connection.client;
    const [direct, groups, roster] = await Promise.all([
      client.from('direct_conversations').select('id,topic,created_at,participant_a,participant_b'),
      client.from('group_conversations').select('id,name,topic,created_at,owner_id'),
      client.from('group_conversation_members').select('group_id,user_id')
    ]);
    if (!relayIsLiveConnection(connection)) return;
    if (direct.error || groups.error || roster.error) throw Error('Conversation list unavailable');
    const membersByGroup = new Map();
    for (const member of roster.data || []) {
      if (!membersByGroup.has(member.group_id)) membersByGroup.set(member.group_id, []);
      membersByGroup.get(member.group_id).push(member.user_id);
    }
    const groupsWithMembers = (groups.data || []).map(item => [item, true, [item.owner_id, ...(membersByGroup.get(item.id) || [])]]);
    const directWithMembers = (direct.data || []).map(item => [item, false, [item.participant_a, item.participant_b]]);
    let changed = false;
    const authorized = new Set();
    for (const [item, group, members] of [...directWithMembers, ...groupsWithMembers]) {
      const result = relayRegisterLiveChat(item, group, members);
      if (!result) continue;
      authorized.add(result.key);
      changed ||= result.updated;
      relayReconcileLiveRoutes(connection, result.key, state.chats[result.key]);
    }
    for (const [key, chat] of Object.entries(state.chats)) {
      if (!chat.liveTopic || authorized.has(key)) continue;
      changed ||= Boolean(chat.liveMembers?.length);
      chat.liveMembers = [];
      if (connection.channels.has(key)) relayReconcileLiveRoutes(connection, key, chat);
    }
    connection.ready = true;
    if (changed) {
      saveDemo();
      if (sidebar.dataset.tab === 'chats') renderSidebar();
    }
    relayUpdateLiveStatus();
    relayFlushLiveQueue(connection);
  } catch {
    if (reportError && relayIsLiveConnection(connection)) announce('Could not load live conversations. Check your connection.');
    relayFlushLiveQueue(connection);
  } finally {
    connection.syncing = false;
  }
}

function relayLiveStatus(id) {
  const connection = relayLiveConnection;
  const peers = state.chats[id]?.liveMembers;
  if (connection?.ready && !peers?.length) return 'Private chat unavailable';
  const pairs = [...(connection?.channels.get(id)?.values() || [])];
  if (relayPhoneRegistration && !navigator.onLine) return 'Offline · Waiting for connection';
  if (pairs.some(pair => pair.outbound.status === 'SUBSCRIBED')) return relayPhoneRegistration
    ? 'Unverified number · Encrypted messages' : 'Private chat · Messages retry from this device';
  if (relayPhoneRegistration && connection?.ready && navigator.onLine) return 'Encrypted messages';
  if (pairs.some(pair => ['CHANNEL_ERROR','TIMED_OUT','CLOSED'].includes(pair.outbound.status))) return 'Reconnecting · Messages queued';
  return 'Connecting to private chat…';
}

function relayUpdateLiveStatus() {
  const label = detail.querySelector('[data-live-status]');
  if (label) {
    const activity = relayChatActivityLabel(state.chat);
    label.textContent = activity;
    label.hidden = !activity;
  }
}

function relayChatActivityLabel(id) {
  const status = relayLiveStatus(id);
  return ['Unverified number · Encrypted messages','Encrypted messages','Private chat · Messages retry from this device'].includes(status) ? '' : status;
}

function relayChatNotice(id) {
  const note = relayPhoneRegistration ? 'Unverified number · Encrypted messages' : 'Private chat · Encrypted messages';
  const activity = relayChatActivityLabel(id);
  return `<aside class="chat-notice"><span>${escapeHtml(note)}</span>
    <span data-live-status role="status"${activity ? '' : ' hidden'}>${escapeHtml(activity)}</span></aside>`;
}

function relayLiveSenderLabel(message) {
  return message.liveSender ? 'Member · ' + message.liveSender.slice(-6) : 'Group member';
}

function relayLiveDeliveryLabel(message) {
  if (!message.sent || !message.delivery) return '';
  const {waiting, total} = message.delivery;
  const delivered = total - waiting.length;
  if (relayPhoneRegistration) {
    const read = message.delivery.read?.length === total;
    const sent = waiting.every(peer => message.delivery.submitted?.includes(peer));
    const expired = waiting.length && (message.delivery.deadline <= Date.now() ||
      waiting.every(peer => message.delivery.unavailable?.includes(peer)));
    const status = read ? 'Read' : !waiting.length ? 'Delivered' : expired ? 'Expired' : sent ? 'Sent' : 'Queued';
    const glyph = read || !waiting.length ? 'check' : expired ? 'expired' : sent ? 'tick' : 'queued';
    const label = delivered && waiting.length ? `${status} · Delivered ${delivered}/${total}` : status;
    return `<span class="live-delivery-status" data-status="${status}" role="img" title="${label}" aria-label="${label}">${icon(glyph)}</span>`;
  }
  const label = !waiting.length ? 'Delivered' : delivered ? `Delivered ${delivered}/${total}` : 'Queued';
  return `<span class="live-delivery-status">${label}</span>`;
}

function relayExpireRecipient(connection, key, peer, message) {
  if (!relayIsLiveConnection(connection)) return;
  const unavailable = message.delivery.unavailable ||= [];
  if (!unavailable.includes(peer)) unavailable.push(peer);
  connection.retry.delete(message.liveId + ':' + peer);
  saveDemo(true);
  relayRefreshLiveView(key);
}

function relayLiveComposer(id) {
  return `<div class="live-composer">
    ${relayPhoneRegistration ? relayAndroidComposer() : `<form class="composer" id="message-form" data-composer-chat="${id}">
      <textarea id="message" rows="1" maxlength="2000" placeholder="Message…" aria-label="Message"></textarea>
      <button class="icon-button primary" type="submit" aria-label="Send message">${icon('send')}</button>
    </form>`}
  </div>`;
}

function relaySendLiveText(field) {
  if (!relayQueueLiveMessage(state.chat, field.value.trim())) return;
  stageSentMessage(state.chat, field.form);
  field.value = '';
  render();
  detail.querySelector('#message')?.focus();
}

function relayQueueLiveMessage(key, text, media) {
  return relayQueueLiveMessages(key, [{text, media}]);
}

function relayQueueLiveMessages(key, messages) {
  const chat = state.chats[key];
  if (messages.some(({text}) => !text || text.length > 2000) || state.blocked.includes(key) || chatIsLocked(key)) return false;
  if (!chat?.liveMembers?.length) {
    announce('This conversation has no verified recipient on this device.');
    return;
  }
  const waiting = [...chat.liveMembers];
  const delivery = {waiting, total: waiting.length};
  if (relayPhoneRegistration) {
    const lifetime = relayUsesSharedTimer(chat) ? 7 * 86400000 : relayDisappearingOptions[chat.disappearing] || 7 * 86400000;
    delivery.deadline = Date.now() + Math.min(lifetime, 7 * 86400000);
  }
  const pending = messages.map(message => ({...message, liveId: crypto.randomUUID(),
    delivery: {...delivery, waiting: [...delivery.waiting]}}));
  if (!appendChatMessages(key, pending, {durable: true})) {
    announce('This device could not save the message. Your draft is still here.');
    return;
  }
  relayFlushLiveQueue();
  return true;
}

function relayShowLiveChatForm(group) {
  const fields = group
    ? '<label class="field-label">Group name<input class="text-field" name="name" maxlength="80" required></label><label class="field-label">Member account IDs<textarea class="text-field" name="members" rows="3" required placeholder="One account ID per line"></textarea></label>'
    : '<label class="field-label">Recipient account ID<input class="text-field" name="peer" maxlength="36" required></label><label class="field-label">Name on this device<input class="text-field" name="name" maxlength="80"></label>';
  showDialog(group ? 'New live group' : 'New live chat', `<form class="auth-form" id="${group ? 'live-group-form' : 'live-direct-form'}">
    ${fields}<p class="form-feedback" role="alert"></p><button type="submit" class="primary-button">${group ? 'Create group' : 'Open chat'}</button>
  </form>`);
}

async function relayOpenLiveChat(form, group) {
  const connection = relayLiveConnection;
  const feedback = form.querySelector('.form-feedback');
  if (!relayIsLiveConnection(connection) || !connection.client) {
    feedback.textContent = 'Live chat is still connecting.';
    return;
  }
  const values = new FormData(form);
  const name = values.get('name').trim();
  const ids = group ? values.get('members').trim().split(/[\s,]+/) : [values.get('peer').trim()];
  if (ids.some(id => !relayLiveUuid.test(id))) {
    feedback.textContent = 'Enter valid account IDs from the users’ Account settings.';
    return;
  }
  if (group && !name) {
    feedback.textContent = 'Enter a group name.';
    return;
  }
  const button = form.querySelector('[type=submit]');
  button.disabled = true;
  feedback.textContent = '';
  try {
    const {data, error} = group
      ? await connection.client.rpc('create_group_conversation', {group_name: name, member_ids: ids})
      : await connection.client.rpc('open_direct_conversation', {peer_id: ids[0]});
    if (!form.isConnected || !dialog.open || !relayIsLiveConnection(connection)) return;
    if (error) throw error;
    const item = Array.isArray(data) ? data[0] : data;
    const members = group ? [item?.owner_id, ...ids] : [item?.participant_a, item?.participant_b];
    const result = item && relayRegisterLiveChat(item, group, members, name);
    if (!result) throw Error('Conversation returned no valid topic');
    relayReconcileLiveRoutes(connection, result.key, state.chats[result.key]);
    actions['pick-chat'](result.key);
  } catch {
    if (form.isConnected) feedback.textContent = 'Could not open the chat. Check that each account ID belongs to another test user.';
  } finally {
    button.disabled = false;
  }
}

formActions['live-direct-form'] = form => relayOpenLiveChat(form, false);
formActions['live-group-form'] = form => relayOpenLiveChat(form, true);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && relayLiveConnection) relaySyncLiveChats();
});
