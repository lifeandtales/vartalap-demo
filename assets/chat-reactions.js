'use strict';

const chatReactionChoices = new Map([['👍','Like'],['❤️','Love'],['😂','Laugh'],['😮','Surprised'],['😢','Sad'],['🙏','Thanks']]);
const selectedMessages = new Set();
let messageSelectionChat = null;
let reactionPicker;
let reactionPress;
let suppressReactionClick = false;
const messageHoldMs = 500;

function reactionAuthor() {
  return relayPhoneRegistration && relaySession ? relayLiveAccountUuid(relaySession.accountId) : 'this-device';
}

function relayFindReactionTarget(key, target, author) {
  return state.chats[key]?.messages.find(message =>
    message.liveId === target && (message.sent ? reactionAuthor() : message.liveSender) === author);
}

function relayMessageWasDeleted(key,id,author) {
  return Boolean(state.chats[key]?.deletedMessages?.some(entry =>
    entry.id === id && entry.author === author && entry.until > Date.now()));
}

function relayReactionBadges(message,index) {
  const counts = new Map();
  for (const {emoji} of Object.values(message.reactions || {})) {
    if (chatReactionChoices.has(emoji)) counts.set(emoji,(counts.get(emoji) || 0)+1);
  }
  if (!counts.size) return '';
  const label = [...counts].map(([emoji,count]) => chatReactionChoices.get(emoji) + ' ' + count).join(', ');
  return `<button class="message-reactions" type="button" data-action="message-reactions" data-value="${index}" aria-label="Reactions: ${label}">
    ${[...counts].map(([emoji,count]) => `<span>${emoji}${count>1 ? ' '+count : ''}</span>`).join('')}
  </button>`;
}

function storeOwnReaction(key,message,emoji) {
  const chat = state.chats[key];
  if (!chat?.messages.includes(message) || chatIsLocked(key) || state.blocked.includes(key)) return false;
  const mine = reactionAuthor();
  const previous = message.reactions;
  const old = previous?.[mine];
  const reaction = {emoji:old?.emoji === emoji ? null : emoji,rev:Math.max(Date.now(),(old?.rev || 0)+1)};
  const priorQueue = state.reactionOutbox;
  if (relayPhoneRegistration && chat.liveTopic) {
    if (!relayCanonicalLiveId(message.liveId) || !chat.liveMembers?.length) return false;
    const author = message.sent ? mine : message.liveSender;
    if (!relayCanonicalLiveId(author)) return false;
    const deadline = Math.min(message.expiresAt || Infinity,Date.now()+7*86400000);
    const waiting = [...chat.liveMembers];
    const id = crypto.randomUUID();
    const target = {id, key, deadline, waiting, reaction:{...reaction,target:message.liveId,author}};
    state.reactionOutbox = [...priorQueue.filter(item => item.key !== key ||
      item.reaction.target !== message.liveId || item.reaction.author !== author),target];
  }
  message.reactions = {...previous,[mine]:reaction};
  if (!saveDemo(true)) {
    if (previous) message.reactions = previous;
    else delete message.reactions;
    state.reactionOutbox = priorQueue;
    return false;
  }
  flushChatReactions(relayLiveConnection);
  return true;
}

function relayAcceptChatReaction(connection,key,peer,reaction) {
  if (!relayIsLiveConnection(connection) || !state.chats[key]?.liveMembers.includes(peer) ||
      state.blocked.includes(key) || !reaction || !relayCanonicalLiveId(reaction.target) ||
      !relayCanonicalLiveId(reaction.author) || !Number.isSafeInteger(reaction.rev) ||
      reaction.rev < 1 || reaction.rev > Date.now()+86400000 ||
      (reaction.emoji !== null && !chatReactionChoices.has(reaction.emoji))) return false;
  // The matching message can arrive later, especially if it contains a file.
  // Leave its encrypted reaction queued until the original is available.
  const message = relayFindReactionTarget(key,reaction.target,reaction.author);
  if (!message) return relayMessageWasDeleted(key,reaction.target,reaction.author);
  const previous = message.reactions;
  if (previous?.[peer]?.rev >= reaction.rev) return true;
  message.reactions = {...previous,[peer]:{emoji:reaction.emoji,rev:reaction.rev}};
  if (!saveDemo(true)) {
    if (previous) message.reactions = previous;
    else delete message.reactions;
    return false;
  }
  if (state.tab === 'chats' && state.chat === key) renderDetail(false);
  return true;
}

async function flushChatReactions(connection) {
  if (!relayPhoneRegistration || !relayIsLiveConnection(connection) || !connection.ready || connection.flushingReactions) return;
  connection.flushingReactions = true;
  try {
    // Each recipient has their own encrypted envelope, just like chat text.
    for (const item of [...state.reactionOutbox]) {
      if (!relayIsLiveConnection(connection)) return;
      const {id,key,reaction,deadline} = item;
      const chat = state.chats[key];
      if (!chat || deadline <= Date.now() || !relayFindReactionTarget(key,reaction.target,reaction.author)) {
        state.reactionOutbox = state.reactionOutbox.filter(other => other !== item);
        saveDemo(true);
        continue;
      }
      if (state.blocked.includes(key)) continue;
      for (const peer of [...item.waiting]) {
        if (!relayIsLiveConnection(connection) || !state.reactionOutbox.includes(item)) break;
        const route = connection.channels.get(key)?.get(peer)?.outbound;
        if (!route || !chat.liveMembers.includes(peer)) continue;
        try {
          if (!await relaySendPhonePacket(connection,key,route,peer,'chat-text',{id,reaction,deadline})) continue;
          if (!relayIsLiveConnection(connection) || !state.reactionOutbox.includes(item)) break;
          item.waiting = item.waiting.filter(user => user !== peer);
          if (!item.waiting.length) state.reactionOutbox = state.reactionOutbox.filter(other => other !== item);
          saveDemo(true);
        } catch { /* Retry from this device when it reconnects. */ }
      }
    }
  } finally { connection.flushingReactions = false; }
}

function activeSelectedMessages(key = state.chat) {
  if (state.tab !== 'chats' || key !== messageSelectionChat || chatIsLocked(key) ||
      (isPhoneLayout() && !state.mobileDetail)) return [];
  return state.chats[key]?.messages.filter(message => selectedMessages.has(message)) || [];
}

function messageIsSelected(message,key) {
  return messageSelectionChat === key && selectedMessages.has(message);
}

function clearMessageSelection() {
  messageSelectionChat = null;
  selectedMessages.clear();
  closeReactionPicker();
}

function dismissMessageSelection() {
  if (!activeSelectedMessages().length) return false;
  clearMessageSelection();
  renderDetail(false);
  return true;
}

function renderMessageSelectionHeader(messages) {
  const starred = messages.every(message => message.starred);
  const pinned = messages.every(message => message.pinnedMessage);
  return `<header class="detail-header message-selection-bar" aria-label="Selected messages">
    ${button('back','Exit message selection','exit-message-selection','plain')}
    <strong class="message-selection-count" role="status">${messages.length} selected</strong>
    <div class="detail-actions">
      ${button('pin',pinned ? 'Unpin selected messages' : 'Pin selected messages','pin-selected-messages','plain')}
      ${button('star',starred ? 'Unstar selected messages' : 'Star selected messages','star-selected-messages','plain')}
      ${button('trash','Delete selected messages','delete-selected-messages','plain')}
      ${button('overflow','More message actions','more-selected-messages','plain')}
    </div>
  </header>`;
}

function renderPinnedMessages(chat) {
  const pinned = chat.messages.map((message,index) => ({message,index})).filter(item => item.message.pinnedMessage);
  if (!pinned.length) return '';
  const {message,index} = pinned.at(-1);
  const label = pinned.length === 1 ? relayChatPreviewText(message) : `${pinned.length} pinned messages`;
  return `<button class="pinned-message-banner" type="button" data-action="${pinned.length===1?'show-pinned-message':'pinned-messages'}" data-value="${index}">
    ${icon('pin')}<span>${escapeHtml(label)}</span>${icon('next')}
  </button>`;
}

function relayEditSelectedMessages(property) {
  const messages = activeSelectedMessages();
  if (!messages.length) return;
  const previous = messages.map(message => message[property]);
  const active = !messages.every(message => message[property]);
  for (const message of messages) message[property] = active;
  if (!saveDemo(true)) {
    messages.forEach((message,index) => { message[property] = previous[index]; });
    return announce('The selected messages could not be updated.');
  }
  dismissMessageSelection();
  announce(property === 'starred' ? (active ? 'Messages starred' : 'Stars removed') :
    (active ? 'Messages pinned on this device' : 'Messages unpinned'));
}

Object.assign(actions, {
  'exit-message-selection': dismissMessageSelection,
  'pin-selected-messages': () => relayEditSelectedMessages('pinnedMessage'),
  'star-selected-messages': () => relayEditSelectedMessages('starred'),
  'more-selected-messages': () => {
    closeReactionPicker();
    showDialog('Message actions',menuItem('Forward selected messages','forward-selected-messages','','forward') +
      menuItem('Select all messages','select-all-messages','','check'));
  },
  'select-all-messages': () => {
    if (!activeSelectedMessages().length) return;
    dialog.close();
    for (const message of state.chats[state.chat].messages) selectedMessages.add(message);
    renderDetail(false);
  },
  'forward-selected-messages': () => {
    const messages = activeSelectedMessages();
    const key = state.chat;
    if (!messages.length) return;
    dismissMessageSelection();
    chooseShareTargets(messages,key);
  },
  'delete-selected-messages': () => {
    const messages = activeSelectedMessages();
    if (!messages.length) return;
    closeReactionPicker();
    const key = state.chat;
    const session = relaySession;
    showDialog('Delete for me',`<p>Remove ${messages.length === 1 ? 'this message' : 'these '+messages.length+' messages'} from your device?</p>
      <button type="button" class="primary-button danger" id="confirm-message-delete">Delete for me</button>`);
    dialog.querySelector('#confirm-message-delete').onclick = () => {
      if (relaySession !== session || state.chat !== key || chatIsLocked(key)) return;
      const chat = state.chats[key];
      const previous = {messages:chat.messages,time:chat.time,unread:chat.unread,deletedMessages:chat.deletedMessages};
      const removed = previous.messages.filter(message => messages.includes(message));
      const priorQueue = state.reactionOutbox;
      chat.messages = previous.messages.filter(message => !removed.includes(message));
      const now = Date.now();
      const markers = removed.filter(message => message.liveId).map(message =>
        ({id:message.liveId, author:message.sent ? reactionAuthor() : message.liveSender, until:now+7*86400000}));
      if (markers.length) chat.deletedMessages = [...(previous.deletedMessages || []).filter(item => item.until > now),...markers];
      chat.time = chat.messages.at(-1)?.time || '';
      chat.unread = Math.min(chat.unread || 0,chat.messages.length);
      state.reactionOutbox = priorQueue.filter(item => item.key !== key ||
        !removed.some(message => message.liveId === item.reaction.target &&
          (message.sent ? reactionAuthor() : message.liveSender) === item.reaction.author));
      if (!saveDemo(true)) {
        Object.assign(chat,previous);
        state.reactionOutbox = priorQueue;
        return announce('Could not delete the messages on this device.');
      }
      dialog.close();
      clearMessageSelection();
      relayDeleteMessageAttachments(removed);
      render({scrollToEnd:false});
      announce('Messages deleted from this device');
    };
  },
  'pinned-messages': () => {
    const key = state.chat;
    showDialog('Pinned messages',state.chats[key].messages.map((message,index) => message.pinnedMessage ?
      menuItem(relayChatPreviewText(message),'show-pinned-message',index,'pin') : '').join(''));
  },
  'show-pinned-message': index => {
    if (dialog.open) dialog.close();
    const article = detail.querySelector(`.message[data-message="${Number(index)}"]`);
    article?.scrollIntoView({block:'center'});
    article?.focus({preventScroll:true});
  },
  'message-reactions': index => {
    const article = detail.querySelector(`.message[data-message="${Number(index)}"]`);
    if (article) showReactionPicker(article,false);
  }
});

function reactionMessage(article) {
  const key = article?.dataset.chatId;
  if (key !== state.chat || state.tab !== 'chats' || chatIsLocked(key)) return;
  const message = state.chats[key]?.messages[Number(article.dataset.message)];
  return message ? {key,message} : undefined;
}

function closeReactionPicker(restoreFocus = false) {
  if (!reactionPicker) return false;
  const {node,article} = reactionPicker;
  reactionPicker = null;
  node.remove();
  if (restoreFocus && article.isConnected) article.focus({preventScroll:true});
  return true;
}

function showReactionPicker(article, focus) {
  closeReactionPicker();
  const target = reactionMessage(article);
  if (!target || state.blocked.includes(target.key) || dialog.open) return;
  const node = document.createElement('div');
  const selected = target.message.reactions?.[reactionAuthor()]?.emoji;
  node.className = 'reaction-picker';
  node.setAttribute('role','group');
  node.setAttribute('aria-label','React to message');
  node.innerHTML = [...chatReactionChoices].map(([emoji,label]) =>
    `<button type="button" aria-label="${label}" aria-pressed="${selected===emoji}" title="${label}">${emoji}</button>`).join('');
  document.body.append(node);
  reactionPicker = {node,article,scrollTop:detail.querySelector('.message-scroll')?.scrollTop};
  const bounds = article.getBoundingClientRect();
  const container = node.getBoundingClientRect();
  const left = article.classList.contains('sent') ? bounds.right-container.width : bounds.left;
  node.style.left = Math.max(8,Math.min(left,innerWidth-container.width-8)) + 'px';
  const top = bounds.top-container.height-8;
  node.style.top = Math.max(8,Math.min(top >= 8 ? top : bounds.bottom+8,innerHeight-container.height-8)) + 'px';
  [...node.querySelectorAll('button')].forEach((control,index) => {
    control.onclick = () => {
      const emoji = [...chatReactionChoices.keys()][index];
      if (!storeOwnReaction(target.key,target.message,emoji)) {
        closeReactionPicker();
        return announce('This reaction could not be saved.');
      }
      clearMessageSelection();
      renderDetail(false);
    };
  });
  if (focus) node.querySelector('button').focus({preventScroll:true});
}

function beginMessageSelection(article,focusPicker = false) {
  const target = reactionMessage(article);
  if (!target || dialog.open) return;
  const index = Number(article.dataset.message);
  if (messageSelectionChat !== target.key) clearMessageSelection();
  messageSelectionChat = target.key;
  selectedMessages.add(target.message);
  window.getSelection()?.removeAllRanges();
  renderDetail(false);
  const replacement = detail.querySelector(`.message[data-message="${index}"]`);
  if (selectionCouldReact() && replacement) showReactionPicker(replacement,focusPicker);
  else if (focusPicker) replacement?.focus({preventScroll:true});
}

function selectionCouldReact() {
  return activeSelectedMessages().length === 1;
}

function cancelReactionPress() {
  clearTimeout(reactionPress?.timer);
  reactionPress = null;
}

detail.addEventListener('pointerdown', event => {
  if (event.button !== 0 || !event.isPrimary ||
      event.target.closest('button:not(.media-open),input,textarea,video[controls],audio') ||
      event.target.closest('.live-composer')) return;
  const article = event.target.closest('article.message[data-message]');
  if (!article || !reactionMessage(article)) return;
  cancelReactionPress();
  const press = {id:event.pointerId,x:event.clientX,y:event.clientY,article};
  press.timer = setTimeout(() => {
    if (reactionPress !== press || !article.isConnected || dialog.open) return;
    reactionPress = null;
    suppressReactionClick = true;
    beginMessageSelection(article);
  },messageHoldMs);
  reactionPress = press;
});
window.addEventListener('pointermove', event => {
  if (reactionPress?.id === event.pointerId && Math.hypot(event.clientX-reactionPress.x,event.clientY-reactionPress.y)>8) cancelReactionPress();
}, {passive:true});
window.addEventListener('pointerup',cancelReactionPress);
window.addEventListener('pointercancel',cancelReactionPress);
window.addEventListener('pointerdown', event => {
  suppressReactionClick = false;
  if (reactionPicker && !reactionPicker.node.contains(event.target)) closeReactionPicker();
},true);
detail.addEventListener('scroll', event => {
  cancelReactionPress();
  if (event.target.scrollTop !== reactionPicker?.scrollTop) closeReactionPicker();
},true);
window.addEventListener('resize',() => closeReactionPicker());

detail.addEventListener('contextmenu', event => {
  const article = event.target.closest('article.message[data-message]');
  if (!article || !reactionMessage(article)) return;
  event.preventDefault();
  if (suppressReactionClick || reactionPress || event.pointerType === 'touch' ||
      event.sourceCapabilities?.firesTouchEvents) return;
  cancelReactionPress();
  beginMessageSelection(article,event.button===2);
});

document.addEventListener('click', event => {
  if (suppressReactionClick && event.detail) {
    suppressReactionClick = false;
    event.preventDefault();
    event.stopImmediatePropagation();
    return;
  }
  if (!activeSelectedMessages().length) return;
  const article = event.target.closest('article.message[data-message]');
  const target = reactionMessage(article);
  if (!target || !detail.contains(article)) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (selectedMessages.has(target.message)) selectedMessages.delete(target.message);
  else selectedMessages.add(target.message);
  if (!selectedMessages.size) clearMessageSelection();
  renderDetail(false);
},true);

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !dialog.open && (closeReactionPicker(true) || dismissMessageSelection())) {
    event.preventDefault();
    event.stopImmediatePropagation();
    return;
  }
  const article = event.target.closest('article.message[data-message]');
  if (article && reactionMessage(article) && (event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey))) {
    event.preventDefault();
    event.stopImmediatePropagation();
    beginMessageSelection(article,true);
  } else if (article === event.target && activeSelectedMessages().length && (event.key === ' ' || event.key === 'Enter')) {
    event.preventDefault();
    article.click();
  }
},true);
