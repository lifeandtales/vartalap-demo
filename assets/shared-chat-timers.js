'use strict';

function relayUsesSharedTimer(chat) {
  return relayPhoneRegistration && chat?.liveTopic?.startsWith('direct:');
}

function relayChatTimerOption(id) {
  const chat = state.chats[id];
  return (relayUsesSharedTimer(chat) ? chat.sharedTimer?.duration : chat?.disappearing) || 'off';
}

function relayChatExpiryPending(id, now = Date.now()) {
  const timer = state.chats?.[id]?.sharedTimer;
  return Boolean(timer && timer.localDeadline <= now) || Boolean(relayLiveConnection?.retiredChats?.has(id));
}

function relaySharedTimerNotice(id) {
  const timer = state.chats[id]?.sharedTimer;
  if (!timer) return '';
  const deadline = new Date(timer.expiresAt);
  const date = deadline.toLocaleString(undefined, {dateStyle:'medium', timeStyle:'short'});
  return `<button class="shared-chat-timer" type="button" data-action="profile-disappearing" data-value="${id}">
    ${icon('timer')}<span>Disappearing chat · ${relayDisappearingLabels[timer.duration]}<small>Clears on ${escapeHtml(date)}</small></span>
  </button>`;
}

function relayRemoveRetiredChat(connection, key) {
  const chat = state.chats[key];
  if (!chat) return false;
  const {messages} = chat;
  if (currentCall?.key === key) endDirectCall(undefined,false);
  delete state.chats[key];
  delete state.connectedPeople[key];
  delete people[key];
  state.selected.delete(key);
  if (!state.selected.size) state.selecting = false;
  state.shortcuts = state.shortcuts.filter(id => id !== key);
  state.blocked = state.blocked.filter(id => id !== key);
  state.reactionOutbox = state.reactionOutbox.filter(item => item.key !== key);
  const selectedCall = state.calls[state.call];
  state.calls = state.calls.filter(call => call.person !== key);
  if (selectedCall) {
    const remaining = state.calls.indexOf(selectedCall);
    state.call = remaining < 0 ? null : remaining;
    if (remaining < 0 && state.tab === 'calls') state.mobileDetail = false;
  }
  if (state.stories.some(story => story.person === key && story.id === state.story)) {
    state.story = null;
    if (state.tab === 'stories') state.mobileDetail = false;
  }
  state.stories = state.stories.filter(story => story.person !== key);
  for (const list of state.chatLists) list.chats = list.chats.filter(id => id !== key);
  relayClearPendingAttachments(key);
  clearPeerProfilePhoto(key);
  const channel = connection.channels.get(key)?.values().next().value?.outbound.channel;
  connection.channels.delete(key);
  if (channel) connection.client.removeChannel(channel).catch(() => {});
  if (state.chat === key) {
    clearMessageSelection();
    unlockedChat = null;
    if (dialog.open && (state.tab === 'chats' || dialog.dataset.chatSubview === key)) dialog.close();
    state.chat = null;
    state.mobileDetail = false;
    if (relayOpenedRoom === key) relayOpenedRoom = null;
    announce('The disappearing conversation was cleared.');
  }
  if (saveDemo(true)) relayDeleteMessageAttachments(messages);
  return true;
}

function relayApplySharedChatTimers(connection, response) {
  const checkedAt = Date.parse(response.timer_checked_at);
  if (!Number.isFinite(checkedAt) || !Array.isArray(response.timers) || !Array.isArray(response.retired_rooms) ||
      checkedAt < (connection.timerCheckedAt || 0)) return false;
  connection.timerCheckedAt = checkedAt;
  const retired = connection.retiredChats ||= new Set();
  let changed = false;
  for (const id of response.retired_rooms) {
    if (!relayCanonicalLiveId(id)) continue;
    const key = 'live-' + id;
    retired.add(key);
    if (relayRemoveRetiredChat(connection, key)) changed = true;
  }
  const timers = new Map(response.timers.map(timer => ['live-' + timer.room_id, timer]));
  for (const [key, chat] of Object.entries(state.chats)) {
    if (!relayUsesSharedTimer(chat)) continue;
    const timer = timers.get(key);
    const expiresAt = Date.parse(timer?.expires_at);
    const current = chat.sharedTimer;
    if (Number.isFinite(expiresAt) && relayDisappearingOptions[timer.duration]) {
      if (current?.expiresAt === expiresAt && current.duration === timer.duration) continue;
      chat.sharedTimer = {duration:timer.duration, expiresAt, localDeadline:Date.now() + expiresAt - checkedAt};
      changed = true;
    } else if (current) {
      delete chat.sharedTimer;
      changed = true;
    }
  }
  if (changed) saveDemo(true);
  return changed;
}

function relayConfirmSharedChatTimer(id, duration) {
  const label = relayDisappearingLabels[duration];
  const expiry = duration === 'off' ? 'Turning the timer off cancels the scheduled deletion for both people.' :
    `All messages and media in this conversation, including earlier messages, will be cleared for both people after ${label}.`;
  const back = dialog.dataset.chatBack || 'profile-back';
  showDialog('Disappearing chat', `<p>${expiry}</p><p class="form-feedback" role="alert"></p>
    <div class="dialog-actions">
      <button type="button" data-action="profile-disappearing" data-value="${id}" class="text-button">Cancel</button>
      <button type="button" data-action="confirm-shared-chat-timer" data-value="${id}:${duration}" class="primary-button">${duration === 'off' ? 'Turn off timer' : 'Set timer'}</button>
    </div>`);
  dialog.dataset.chatBack = back;
}

actions['confirm-shared-chat-timer'] = async value => {
  const [key, duration] = value.split(':');
  const connection = relayLiveConnection;
  const room = relayCanonicalLiveId(key.slice(5));
  const button = dialog.querySelector('[data-action="confirm-shared-chat-timer"]');
  const feedback = dialog.querySelector('.form-feedback');
  if (!room || !Object.hasOwn(relayDisappearingOptions, duration) || !relayUsesSharedTimer(state.chats[key])) return;
  if (!relayIsLiveConnection(connection) || !navigator.onLine) {
    if (feedback) feedback.textContent = 'Connect to update the timer for both people.';
    return;
  }
  if (button) button.disabled = true;
  try {
    const response = await relaySupabaseRequest('/rest/v1/rpc/vartalap_chat_timer', {
      method:'POST', body:{account_key:relayIdentity.secret,room,duration}
    });
    if (!relayIsLiveConnection(connection)) return;
    if (response.error === 'expired') {
      if (dialog.open) dialog.close();
      await relaySyncLiveChats(connection);
      return;
    }
    if (response.error === 'update_required') {
      if (feedback?.isConnected) feedback.textContent = 'Both people need a version that supports shared chat timers.';
      return;
    }
    if (response.error === 'blocked') {
      if (feedback?.isConnected) feedback.textContent = 'A blocked chat cannot start or change a disappearing timer.';
      return;
    }
    relayApplySharedChatTimers(connection,response);
    if (button?.isConnected && dialog.open) dialog.close();
    render({scrollToEnd:false});
    announce(duration === 'off' ? 'Disappearing timer turned off for both people.' : 'Disappearing timer set for both people.');
  } catch {
    if (feedback?.isConnected) feedback.textContent = 'Could not update the timer. Try again when connected.';
  } finally { if (button) button.disabled = false; }
};
