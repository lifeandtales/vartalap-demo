'use strict';

function positionConversationMenu() {
  const trigger = detail.querySelector('[data-action="chat-menu"]');
  if (!trigger || !dialog.open || !dialog.classList.contains('conversation-menu')) return;
  const bounds = trigger.getBoundingClientRect();
  const left = Math.max(8, Math.min(bounds.right - dialog.offsetWidth, innerWidth - dialog.offsetWidth - 8));
  const top = Math.max(8, Math.min(bounds.bottom + 6, innerHeight - dialog.offsetHeight - 8));
  dialog.style.setProperty('--conversation-menu-left', `${left}px`);
  dialog.style.setProperty('--conversation-menu-top', `${top}px`);
}

function showDesktopConversationMenu(id, more = false) {
  const chat = state.chats[id];
  const person = people[id];
  if (isPhoneLayout() || state.tab !== 'chats' || state.chat !== id || !chat || !person) return;
  const blocked = state.blocked.includes(id);
  const shortcut = state.shortcuts.includes(id);
  const items = more ? [
    ['Report', 'desktop-chat-report', 'flag'],
    ...(person.group ? [] : [[blocked ? 'Unblock' : 'Block', 'desktop-chat-block', 'ban']]),
    ['Clear chat', 'desktop-chat-clear', 'trash'],
    ['Export chat', 'profile-export', 'export'],
    [shortcut ? 'Remove shortcut' : 'Add shortcut', 'desktop-chat-shortcut', 'pin'],
    ['Add to list', 'desktop-chat-lists', 'plus']
  ] : [
    [chat.archived ? 'Unarchive' : 'Archive', 'archive', 'archive'],
    [person.group ? 'View group' : 'View contact', 'contact', person.group ? 'group' : 'person'],
    ...(person.group ? [] : [['Create group', 'profile-create-group', 'group']]),
    ['Search', 'desktop-chat-search', 'search'],
    ['Media, links and documents', 'desktop-chat-shared', 'media'],
    [chat.muted ? 'Unmute notifications' : 'Mute notifications', 'mute', chat.muted ? 'bell' : 'mute'],
    ['Disappearing messages', 'desktop-chat-disappearing', 'timer'],
    ['Chat theme', 'desktop-chat-theme', 'palette'],
    ['More', 'desktop-chat-more', 'more']
  ];
  showDialog(more ? 'More' : 'Conversation actions', items.map(([label, action, glyph]) => menuItem(label, action, id, glyph)).join(''));
  dialog.dataset.desktopConversation = id;
  dialog.classList.add('conversation-menu');
  if (more) dialog.querySelector('.dialog-header').insertAdjacentHTML('afterbegin',
    button('back', 'Back to conversation actions', 'desktop-chat-menu', 'plain', id));
  positionConversationMenu();
  dialog.querySelector('.menu-item')?.focus({preventScroll: true});
}

function showConversationSearch(id) {
  relayProfileView(id, 'Search conversation', `
    <label class="search-box conversation-search">${icon('search')}
      <input id="conversation-search" type="search" aria-label="Search messages in ${escapeHtml(people[id].name)}" placeholder="Search messages">
    </label>
    <p id="search-result-count" class="conversation-search-count" role="status"></p>
    <div id="conversation-search-results" class="contact-item-list"></div>
  `, 'desktop-chat-menu');
  document.querySelector('#conversation-search').focus();
  renderConversationSearchResults();
}

function renderConversationSearchResults() {
  const input = dialog.querySelector('#conversation-search');
  if (!dialog.open || !input) return;
  const id = dialog.dataset.chatSubview;
  const query = input.value.trim().toLowerCase();
  const messages = state.chats[id]?.messages || [];
  const matches = query ? messages.flatMap((message, index) => {
    if (!message.text.toLowerCase().includes(query)) return [];
    const sender = message.sent ? 'You' : people[id].name;
    return [`<button type="button" class="shared-item conversation-search-result" data-action="profile-show-message" data-value="${id}:${index}">
      ${icon('chats')}<span><strong>${escapeHtml(message.text)}</strong><small>${escapeHtml(sender)} · ${escapeHtml(message.time)}</small></span>
      ${icon('next')}</button>`];
  }).reverse() : [];
  dialog.querySelector('#search-result-count').textContent = query
    ? (matches.length === 1 ? '1 matching message' : `${matches.length} matching messages`)
    : 'Enter a word or phrase from this conversation.';
  const results = dialog.querySelector('#conversation-search-results');
  results.innerHTML = matches.join('') || (query ? '<p class="contact-empty">No messages match your search.</p>' : '');
  results.hidden = !query;
}

function showConversationLists(targets) {
  const ids = (Array.isArray(targets) ? targets : [targets]).filter(id => state.chats[id]);
  if (!ids.length) return;
  const listRows = state.chatLists.map(list => {
    const included = ids.every(id => list.chats.includes(id));
    return `<button type="button" class="contact-option chat-list-choice" data-action="toggle-chat-list"
        data-value="${list.id}" aria-pressed="${included}">
      <span class="contact-option-icon">${icon('chats')}</span><span class="contact-option-label">${escapeHtml(list.name)}</span>
      <span class="contact-option-value">${included ? 'Added' : 'Add'}</span>
    </button>`;
  }).join('');
  showDialog('Add to list', `
    <p>Choose a list or create a new filter for Chats.</p>
    ${listRows ? `<div class="contact-choice-list" aria-label="Your chat lists">${listRows}</div>` : ''}
    <form id="new-chat-list-form" class="auth-form">
      <label class="field-label" for="chat-list-name">New list name</label>
      <input class="text-field" id="chat-list-name" name="listName" maxlength="30" autocomplete="off" required>
      <p class="form-feedback" role="alert"></p>
      <button type="submit" class="primary-button">Create list and add ${ids.length === 1 ? 'chat' : 'chats'}</button>
    </form>`);
  dialog.querySelector('#new-chat-list-form').dataset.targets = JSON.stringify(ids);
}

function listTargets(form) {
  return JSON.parse(form.dataset.targets).filter(id => state.chats[id]);
}

function showConversationShortcut(id) {
  const saved = state.shortcuts.includes(id);
  const title = saved ? 'Remove shortcut' : 'Add shortcut';
  relayProfileView(id, title, `
    <p>वार्तालाप saves this shortcut in the preview. Find it under Chats → ⋯ → Chat shortcuts.</p>
    <div class="dialog-actions"><button class="text-button" type="button" data-action="desktop-chat-more" data-value="${id}">Cancel</button>
      <button class="primary-button" type="button" data-action="shortcut" data-value="${id}">${title}</button>
    </div>`, 'desktop-chat-more');
}

Object.assign(actions, {
  'desktop-chat-menu': id => showDesktopConversationMenu(id),
  'desktop-chat-more': id => showDesktopConversationMenu(id, true),
  'desktop-chat-search': showConversationSearch,
  'desktop-chat-shared': id => relaySharedView(id, 'media', 'desktop-chat-menu'),
  'desktop-chat-disappearing': id => relayProfileOptions(id, 'disappearing', 'desktop-chat-menu'),
  'desktop-chat-theme': id => relayProfileOptions(id, 'theme', 'desktop-chat-menu'),
  'desktop-chat-report': id => relayReportContact(id, 'desktop-chat-more'),
  'desktop-chat-block': id => state.blocked.includes(id) ? actions.unblock(id) :
    relayProfileConfirm(id, 'Block contact', 'This contact will stay in your chat list, and sending them messages will be disabled.', 'confirm-block', 'desktop-chat-more'),
  'desktop-chat-clear': id => relayProfileConfirm(id, 'Clear chat', 'Remove all messages from this demo conversation?', 'confirm-clear', 'desktop-chat-more'),
  'desktop-chat-shortcut': showConversationShortcut,
  'desktop-chat-lists': showConversationLists,
  'toggle-chat-list': listId => {
    const ids = listTargets(dialog.querySelector('#new-chat-list-form'));
    const list = state.chatLists.find(item => item.id === listId);
    if (!list || !ids.length) return;
    const remove = ids.every(id => list.chats.includes(id));
    list.chats = remove ? list.chats.filter(id => !ids.includes(id)) : [...new Set([...list.chats, ...ids])];
    relayQueueChatLists();
    finishAction((remove ? 'Removed from ' : 'Added to ') + list.name);
  }
});

formActions['new-chat-list-form'] = form => {
  const chats = listTargets(form);
  const name = new FormData(form).get('listName').trim();
  if (!chats.length) return;
  const taken = ['All','Unread','Businesses','Favourites','Groups','Archived', ...state.chatLists.map(list => list.name)];
  if (!name || taken.some(item => item.toLowerCase() === name.toLowerCase())) {
    form.querySelector('.form-feedback').textContent = name ? 'A list with this name already exists.' : 'Enter a name for your list.';
    return;
  }
  state.chatLists.push({id: 'list-' + relayId(), name, chats});
  relayQueueChatLists();
  finishAction('Added to ' + name);
};

actions['settings-edit-list'] = id => {
  const list = state.chatLists.find(item => item.id === id);
  const chats = Object.keys(state.chats).filter(key => people[key] && !state.chats[key].hiddenLocally);
  showDialog(list ? 'Edit list' : 'New list', `<form id="settings-list-form" class="auth-form" data-list="${list?.id || ''}">
    <label class="field-label">List name<input class="text-field" name="name" value="${escapeHtml(list?.name || '')}" maxlength="30" required></label>
    ${chats.length ? `<fieldset class="settings-list-members"><legend>People and groups</legend>${chats.map(key =>
      `<label><input name="chat" type="checkbox" value="${escapeHtml(key)}" ${list?.chats.includes(key) ? 'checked' : ''}>${escapeHtml(people[key].name)}</label>`).join('')}</fieldset>` :
      '<p class="setting-description">You can add chats when they appear in your chat list.</p>'}
    <p class="form-feedback" role="alert"></p>
    <button type="submit" class="primary-button">Save list</button>
    ${list ? `<button type="button" class="text-button" data-action="settings-remove-list" data-value="${list.id}">Remove list</button>` : ''}
  </form>`);
};

formActions['settings-list-form'] = form => {
  const fields = new FormData(form);
  const name = String(fields.get('name')).trim();
  const id = form.dataset.list;
  const chats = [...new Set(fields.getAll('chat'))].filter(key => state.chats[key] && people[key]);
  const taken = ['All','Unread','Businesses','Favourites','Groups','Archived',
    ...state.chatLists.filter(list => list.id !== id).map(list => list.name)];
  if (!name || name.length > 30 || taken.some(item => item.toLowerCase() === name.toLowerCase())) {
    form.querySelector('.form-feedback').textContent = 'Choose a unique list name of up to 30 characters.';
    return;
  }
  const previous = state.chatLists;
  const list = {id:id || 'list-' + relayId(),name,chats};
  state.chatLists = id ? previous.map(item => item.id === id ? list : item) : [...previous,list];
  if (!saveDemo(true)) {
    state.chatLists = previous;
    form.querySelector('.form-feedback').textContent = 'Could not save this list on this device.';
    return;
  }
  relayQueueChatLists();
  finishAction('List saved');
};

actions['settings-remove-list'] = id => confirmAction('Remove list', 'This removes the list filter. Your chats stay in Chats.', 'settings-confirm-remove-list', id);
actions['settings-confirm-remove-list'] = id => {
  const previous = state.chatLists;
  state.chatLists = previous.filter(list => list.id !== id);
  if (!saveDemo(true)) {
    state.chatLists = previous;
    return announce('Could not remove this list.');
  }
  if (state.filter === id) state.filter = 'all';
  relayQueueChatLists();
  finishAction('List removed');
};

dialog.addEventListener('input', event => {
  if (event.target.id === 'conversation-search') renderConversationSearchResults();
});

dialog.addEventListener('close', () => {
  if (dialog.open) return;
  const id = dialog.dataset.desktopConversation;
  dialog.classList.remove('conversation-menu');
  delete dialog.dataset.desktopConversation;
  if (id && state.tab === 'chats' && state.chat === id && !isPhoneLayout() &&
      (document.activeElement === document.body || dialog.contains(document.activeElement))) {
    detail.querySelector('[data-action="chat-menu"]')?.focus({preventScroll: true});
  }
});

window.addEventListener('resize', positionConversationMenu);
