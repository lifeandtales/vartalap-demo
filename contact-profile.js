'use strict';

Object.assign(paths, {
  media: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="9" r="1.5"/><path d="m4 17 5-4 3 2 4-5 4 4"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18h1a1.5 1.5 0 0 0 1-2.6 1.5 1.5 0 0 1 1-2.6h2A4 4 0 0 0 21 12a9 9 0 0 0-9-9Z"/><path d="M7.5 10h.01m3-3h.01m4 0h.01m3 3h.01"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M9 2h6m-3 7v4l3 2m3.5-9L20 4.5"/>',
  shield: '<path d="M12 3 4 6v6c0 4 3 7 8 9 5-2 8-5 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
  share: '<path d="M12 15V3m-4 4 4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
  export: '<path d="M12 3v12m-4-4 4 4 4-4M5 16v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3"/>',
  ban: '<circle cx="12" cy="12" r="9"/><path d="m6 6 12 12"/>',
  flag: '<path d="M5 21V4m0 1c5-4 9 3 14-1v11c-5 4-9-3-14 1"/>',
  link: '<path d="m10 14 4-4m-6 6-1 1a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0m2 8a3.5 3.5 0 0 0 5 0l4-4a3.5 3.5 0 0 0-5-5l-1 1"/>'
});

const relayChatThemes = {relay: 'वार्तालाप mint', grove: 'Grove', lilac: 'Lilac', sunset: 'Sunset'};
const relayDisappearingOptions = {off: 0, day: 86400000, week: 604800000, months: 7776000000};
const relayDisappearingLabels = {off: 'Off', day: '24 hours', week: '7 days', months: '90 days'};
let contactProfileId = '';
let contactProfileScroll = 0;
let expiryTimer;
let sharedCategory = 'media';

function relayChatTheme(chat) {
  if (Object.hasOwn(relayChatThemes, chat.theme)) return chat.theme;
  const preferred = state.preferences['Chat color'];
  return Object.hasOwn(relayChatThemes, preferred) ? preferred : 'relay';
}

function relayScheduleExpiry() {
  clearTimeout(expiryTimer);
  const now = Date.now();
  let next = Infinity;
  const expired = [];
  const previousStories = state.stories.length;
  state.stories = state.stories.filter(story => !story.expiresAt || story.expiresAt > now);
  if (state.stories.length !== previousStories) {
    if (state.story && !state.stories.some(item => item.id === state.story)) {
      state.story = null;
      if (state.tab === 'stories') state.mobileDetail = false;
    }
    saveDemo();
  }
  for (const story of state.stories) if (story.expiresAt) next = Math.min(next, story.expiresAt);
  for (const chat of Object.values(state.chats)) {
    const deadline = chat.sharedTimer?.localDeadline;
    if (deadline > now) next = Math.min(next, deadline);
    const live = chat.messages.filter(message => !message.expiresAt || message.expiresAt > now);
    if (live.length !== chat.messages.length) {
      expired.push(...chat.messages.filter(message => message.expiresAt && message.expiresAt <= now));
      chat.messages = live;
      chat.time = live.at(-1)?.time || '';
      chat.unread = Math.min(chat.unread || 0, live.length);
    }
    for (const message of live) if (message.expiresAt) next = Math.min(next, message.expiresAt);
  }
  if (expired.length) {
    saveDemo();
    relayDeleteMessageAttachments(expired);
  }
  if (Number.isFinite(next)) {
    expiryTimer = setTimeout(() => {
      if (!relayActiveAccount()) return;
      if (Object.keys(state.chats).some(id => relayChatExpiryPending(id))) {
        if (dialog.open && ((state.tab === 'chats' && relayChatExpiryPending(state.chat)) ||
            relayChatExpiryPending(dialog.dataset.chatSubview))) dialog.close();
        relaySyncLiveChats();
      }
      render({scrollToEnd: false});
      if (dialog.open && dialog.querySelector('.contact-item-list:not(#conversation-search-results)')) {
        const category = dialog.querySelector('.profile-categories');
        const id = dialog.dataset.chatSubview;
        if (category) relaySharedView(id, sharedCategory, dialog.dataset.chatBack);
        else relayContactStars(id);
      }
    }, Math.min(2147483647, Math.max(0, next - now)));
  }
}

function contactRow(label, glyph, action, id, value = '', danger = false) {
  return `<button class="contact-option ${danger ? 'contact-danger' : ''}" type="button" data-action="${action}" data-value="${id}">
    <span class="contact-option-icon">${icon(glyph)}</span><span class="contact-option-label">${label}</span>
    ${value ? `<span class="contact-option-value">${value}</span>` : ''}${icon('next')}
  </button>`;
}

function contactToggle(label, glyph, id, property, enabled) {
  return `<label class="contact-option contact-toggle">
    <span class="contact-option-icon">${icon(glyph)}</span><span class="contact-option-label">${label}</span>
    <span class="contact-option-value" aria-hidden="true">${enabled ? 'Yes' : 'No'}</span>
    <input type="checkbox" class="switch" role="switch" data-contact-toggle="${property}" data-contact-id="${id}" ${enabled ? 'checked' : ''}>
  </label>`;
}

function contactCommonGroups(id) {
  return Object.entries(people).filter(([, group]) => group.group && group.members?.includes(id));
}

function relayShowContactProfile(id, back = false) {
  if ((isPhoneLayout() && !relayAndroidLayout) || !people[id] || people[id].group) return;
  if (!back || contactProfileId !== id) contactProfileScroll = 0;
  contactProfileId = id;
  const person = people[id];
  const chat = state.chats[id] || {};
  const groups = contactCommonGroups(id);
  const blocked = state.blocked.includes(id);
  showDialog('Contact profile', `
    <div class="contact-hero">
      ${avatar(id)}
      <h3>${escapeHtml(person.name)}</h3>
      <p class="contact-number">${escapeHtml(person.phone)}${person.phoneContact ? '' : ' <span class="contact-demo-label">Demo number</span>'}</p>
      ${person.bio?.trim() ? `<p class="contact-bio">${escapeHtml(person.bio.trim())}</p>` : ''}
      <div class="contact-call-actions">
        <button type="button" data-action="start-call" data-value="${id}">${icon('calls')}Voice call</button>
        <button type="button" data-action="start-video" data-value="${id}">${icon('video')}Video call</button>
      </div>
    </div>
    <div class="contact-sections">
      <div class="contact-section">
        ${contactRow('Media, links and docs', 'media', 'profile-shared', id)}
        ${contactRow('Starred messages', 'star', 'profile-stars', id)}
      </div>
      <div class="contact-section">
        ${contactToggle('Mute chat', 'mute', id, 'muted', chat.muted)}
        ${contactToggle('Mute status notifications', 'bell', id, 'statusMuted', chat.statusMuted)}
        ${contactRow('Chat theme', 'palette', 'profile-theme', id, relayChatThemes[relayChatTheme(chat)])}
        ${contactRow('Disappearing messages', 'timer', 'profile-disappearing', id, relayDisappearingLabels[relayChatTimerOption(id)])}
        ${contactRow('Advanced chat privacy', 'shield', 'profile-advanced', id)}
        ${contactRow('Encryption', 'lock', 'profile-encryption', id)}
        ${contactRow('Contact details', 'person', 'profile-details', id)}
      </div>
      <div class="contact-section">
        <h4 class="contact-group-heading">Groups in common</h4>
        ${groups.length ? groups.map(([groupId, group]) => row({
          visual: avatar(groupId), title: group.name, subtitle: '<span>Group chat</span>', action: 'pick-chat', value: groupId,
          end: '<span class="chevron">' + icon('next') + '</span>'
        })).join('') : '<p class="contact-empty">No groups in common</p>'}
        ${contactRow('Create group with this contact', 'group', 'profile-create-group', id)}
        ${contactRow('Add to group', 'plus', 'profile-add-group', id)}
      </div>
      <div class="contact-section">
        ${contactRow('Share this contact', 'share', 'profile-share', id)}
        ${contactRow(chat.favorite ? 'Remove from favorites' : 'Add to favorites', 'star', 'profile-favorite', id)}
        ${contactRow('Export chat', 'export', 'profile-export', id)}
        ${contactRow('Clear chat', 'trash', 'profile-clear', id, '', true)}
        ${contactRow(blocked ? 'Unblock' : 'Block', 'ban', 'profile-block', id, '', true)}
        ${contactRow('Report', 'flag', 'profile-report', id, '', true)}
      </div>
    </div>`);
  dialog.classList.add('contact-dialog');
  dialog.querySelector('h3').id = 'contact-profile-name';
  dialog.setAttribute('aria-labelledby', 'contact-profile-name');
  dialog.scrollTop = back ? contactProfileScroll : 0;
  dialog.querySelector('.dialog-header button').focus({preventScroll: true});
}

function relayProfileView(id, title, content, back = 'profile-back') {
  if (dialog.querySelector('.contact-hero')) contactProfileScroll = dialog.scrollTop;
  showDialog(title, content);
  dialog.dataset.chatSubview = id;
  dialog.dataset.chatBack = back;
  if (back === 'profile-back') dialog.classList.add('contact-dialog');
  else dialog.dataset.desktopConversation = id;
  const heading = dialog.querySelector('.dialog-header');
  const backLabel = {'profile-back': 'Back to contact profile', 'desktop-chat-menu': 'Back to conversation actions', 'desktop-chat-more': 'Back to More'}[back];
  heading.insertAdjacentHTML('afterbegin', button('back', backLabel, back, 'plain', id));
  heading.querySelector('h2').setAttribute('tabindex', '-1');
  heading.querySelector('h2').focus({preventScroll: true});
  dialog.scrollTop = 0;
}

function relayContactListChanged() {
  const scroll = sidebar.querySelector('.list')?.scrollTop || 0;
  renderSidebar();
  const list = sidebar.querySelector('.list');
  if (list) list.scrollTop = scroll;
}

function contactChat(id) {
  return state.chats[id] ||= {messages: []};
}

function messageLinks(text) {
  return (text.match(/https?:\/\/[^\s<>"']+/gi) || []).flatMap(match => {
    const candidate = match.replace(/[.,;!?\])]+$/, '');
    try {
      const url = new URL(candidate);
      return ['http:', 'https:'].includes(url.protocol) ? [url] : [];
    } catch {
      return [];
    }
  });
}

function relaySharedView(id, category = 'media', back) {
  sharedCategory = category;
  const messages = state.chats[id]?.messages || [];
  const isMedia = message => Boolean(message.scene || ['image', 'video', 'audio', 'gif', 'sticker'].includes(message.media?.kind) || (message.file && (/^(image|video|audio)\//.test(message.fileType || '') ||
    /\.(png|jpe?g|webp|gif|heic|avif|mp4|mov|webm|mp3|wav|ogg)$/i.test(message.text))));
  const tabs = [['media', 'Media'], ['links', 'Links'], ['documents', 'Documents']];
  let items;
  if (category === 'links') {
    const links = messages.filter(message => !message.file && !message.media).flatMap(message => messageLinks(message.text));
    items = links.map(url => `<a class="shared-item" href="${escapeHtml(url.href)}" ${relayAndroidApp ? '' : 'target="_blank"'} rel="noopener noreferrer">
      ${icon('link')}<span><strong>${escapeHtml(url.hostname)}</strong><small>${escapeHtml(url.href)}</small></span></a>`);
  } else {
    items = messages.flatMap((message, index) => {
      const include = category === 'media' ? isMedia(message) : message.media?.kind === 'file' || (message.file && !isMedia(message));
      if (!include) return [];
      const thumbnail = message.scene ? `<span class="shared-thumb scene scene-${message.scene}"></span>` : icon(category === 'media' ? 'media' : 'storage');
      return [`<button class="shared-item" type="button" data-action="profile-show-message" data-value="${id}:${index}">
        ${thumbnail}<span><strong>${escapeHtml(message.text)}</strong><small>${escapeHtml(message.time)}</small></span>
        ${icon('next')}</button>`];
    });
  }
  const empty = {media: 'No media in this chat yet.', links: 'No links in this chat yet.', documents: 'No documents in this chat yet.'};
  relayProfileView(id, back === 'desktop-chat-menu' ? 'Media, links and documents' : 'Media, links and docs', `
    <div class="profile-categories" role="group" aria-label="Shared items categories">
      ${tabs.map(([key, label]) => `<button type="button" data-action="profile-category" data-value="${id}:${key}"
        aria-pressed="${category === key}">${label}</button>`).join('')}
    </div>
    <div class="contact-item-list">${items.join('') || `<p class="contact-empty">${empty[category]}</p>`}</div>`, back);
}

function relayContactStars(id) {
  const messages = state.chats[id]?.messages || [];
  const stars = messages.flatMap((message, index) => message.starred ? [`<button type="button" class="shared-item"
    data-action="profile-show-message" data-value="${id}:${index}">${icon('star')}
    <span><strong>${escapeHtml(message.text)}</strong><small>${escapeHtml(message.time)}</small></span>${icon('next')}</button>`] : []);
  relayProfileView(id, 'Starred messages', `<div class="contact-item-list">${stars.join('') || '<p class="contact-empty">No starred messages in this chat.</p>'}</div>`);
}

function relayJumpToMessage(value) {
  const [id, index] = value.split(':');
  if (!state.chats[id]?.messages[index]) return;
  dialog.close();
  if (state.tab !== 'chats' || state.chat !== id || (isPhoneLayout() && !state.mobileDetail)) actions['pick-chat'](id);
  requestAnimationFrame(() => {
    const message = detail.querySelector(`[data-message="${Number(index)}"]`);
    if (!message) return;
    message.tabIndex = -1;
    message.scrollIntoView({block: 'center'});
    message.focus({preventScroll: true});
  });
}

function relayProfileOptions(id, kind, back) {
  const theme = kind === 'theme';
  const chat = state.chats[id] || {};
  const options = theme ? relayChatThemes : relayDisappearingLabels;
  const selected = theme ? relayChatTheme(chat) : relayChatTimerOption(id);
  relayProfileView(id, theme ? 'Chat theme' : 'Disappearing messages', `
    <p>${theme ? 'Choose a color for this conversation on desktop.' : 'This timer applies to new messages in this demo chat. Existing messages keep their original setting.'}</p>
    <div class="contact-choice-list" role="group" aria-label="${theme ? 'Chat theme options' : 'Message expiration options'}">
    ${Object.entries(options).map(([key, label]) => `<button type="button" class="contact-option" data-action="profile-save-${kind}"
      data-value="${id}:${key}" aria-pressed="${key === selected}">
      ${theme ? `<span class="theme-swatch" data-chat-theme="${key}"></span>` : `<span class="contact-option-icon">${icon('timer')}</span>`}
      <span class="contact-option-label">${label}</span>${key === selected ? icon('tick') : ''}</button>`).join('')}
    </div>`, back);
}

function relayApplyContactOption(value, key, options) {
  const [id, option] = value.split(':');
  if (!people[id] || !Object.hasOwn(options, option)) return;
  if (key === 'disappearing' && relayUsesSharedTimer(state.chats[id])) {
    if (option !== relayChatTimerOption(id)) relayConfirmSharedChatTimer(id, option);
    return;
  }
  contactChat(id)[key] = option;
  saveDemo();
  if (key === 'theme' && state.tab === 'chats' && state.chat === id) {
    const area = detail.querySelector('.message-scroll');
    if (area) area.dataset.chatTheme = option;
  }
  actions[dialog.dataset.chatBack || 'profile-back'](id);
}

function relayContactDetails(id) {
  const person = people[id];
  relayProfileView(id, 'Contact details', `<dl class="contact-details-list">
    <div><dt>Name</dt><dd>${escapeHtml(person.name)}</dd></div>
    <div><dt>${person.phoneContact ? 'Phone number' : 'Fictional demo phone number'}</dt><dd>${escapeHtml(person.phone)}</dd></div>
  </dl>`);
}

function relayAddGroupPicker(id) {
  const groups = Object.entries(people).filter(([, group]) => group.group && !group.members?.includes(id));
  const entries = groups.map(([groupId, group]) => row({
    visual: avatar(groupId), title: group.name, subtitle: '<span>Group chat</span>',
    action: 'profile-add-to-group', value: `${id}:${groupId}`
  }));
  relayProfileView(id, 'Add to group', entries.join('') || '<p>No eligible groups are available.</p>');
}

function relayAddGroupMember(value) {
  const [id, groupId] = value.split(':');
  const group = people[groupId];
  if (!people[id] || !group?.group || group.members?.includes(id)) return;
  const updated = {...group, members: [...(group.members || []), id]};
  people[groupId] = state.groups[groupId] = updated;
  saveDemo();
  relayShowContactProfile(id, true);
  relayProfileFeedback('Contact added to group.');
}

function relayProfileFeedback(message) {
  const pass = dialog.querySelector('.profile-status');
  if (pass) {
    pass.textContent = message;
    return;
  }
  const status = document.createElement('p');
  status.className = 'profile-status';
  status.setAttribute('role', 'status');
  status.textContent = message;
  dialog.querySelector('.dialog-header').insertAdjacentElement('afterend', status);
}

function relayShareContactPicker(id) {
  const targets = Object.entries(state.chats).filter(([target, chat]) =>
    target !== id && !chat.archived && !state.blocked.includes(target));
  const entries = targets.map(([target]) => row({
    visual: avatar(target), title: people[target].name, subtitle: '<span>Send contact card</span>',
    action: 'profile-share-to-chat', value: `${id}:${target}`
  }));
  relayProfileView(id, 'Share this contact', `<p>Choose a conversation to share this demo contact card.</p>
    ${entries.join('') || '<p>No chats are available to share with.</p>'}`);
}

function relayShareToChat(value) {
  const [id, target] = value.split(':');
  if (!appendChatMessage(target, people[id].name, {contactId: id})) return;
  relayScheduleExpiry();
  relayContactListChanged();
  relayShowContactProfile(id, true);
  relayProfileFeedback('Contact shared.');
}

function relayExportChat(id) {
  const person = people[id];
  const messages = state.chats[id]?.messages || [];
  const lines = messages.map(message => `[${message.time}] ${message.sent ? state.profile.name : person.name}: ${message.text}`);
  const text = [`वार्तालाप chat with ${person.name}`, '', ...lines].join('\n');
  const filename = `relay-${person.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`;
  if (relayAndroidApp) {
    if (window.RelayAndroid?.postMessage) {
      window.RelayAndroid.postMessage(JSON.stringify({filename, text}));
    } else {
      relayProfileFeedback('The Android export is unavailable in this WebView version.');
    }
    return;
  }
  const file = new Blob([text], {type: 'text/plain;charset=utf-8'});
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  relayProfileFeedback('Chat export downloaded as a text file.');
}

function relayProfileConfirm(id, title, text, action, back = 'profile-back') {
  relayProfileView(id, title, `<p>${text}</p><div class="dialog-actions">
    <button class="text-button" type="button" data-action="${back}" data-value="${id}">Cancel</button>
    <button class="primary-button danger" type="button" data-action="${action}" data-value="${id}">${title}</button>
  </div>`, back);
  dialog.querySelector('.dialog-actions .text-button').focus({preventScroll: true});
}

function relayReportContact(id, back = 'profile-back') {
  relayProfileView(id, people[id].group ? 'Report group' : 'Report contact', `<p>This is a simulated report. Nothing is sent outside this preview.</p>
    <form id="contact-report-form" class="auth-form">
      <input type="hidden" name="contact" value="${id}">
      <label class="field-label" for="report-reason">Reason</label>
      <select id="report-reason" name="reason" class="text-field">
        <option value="Spam">Spam</option><option value="Harassment">Harassment</option><option value="Other">Other</option>
      </select>
      <div class="dialog-actions"><button class="text-button" type="button" data-action="${back}" data-value="${id}">Cancel</button>
        <button class="primary-button danger" type="submit">Submit demo report</button></div>
    </form>`, back);
}

Object.assign(actions, {
  'profile-back': id => relayShowContactProfile(id, true),
  'profile-shared': id => relaySharedView(id),
  'profile-category': value => {
    const [id, category] = value.split(':');
    relaySharedView(id, category, dialog.dataset.chatBack);
    dialog.querySelector('.profile-categories [aria-pressed="true"]')?.focus({preventScroll: true});
  },
  'profile-stars': relayContactStars,
  'profile-show-message': relayJumpToMessage,
  'profile-theme': id => relayProfileOptions(id, 'theme'),
  'profile-disappearing': id => relayProfileOptions(id, 'disappearing'),
  'profile-save-theme': value => relayApplyContactOption(value, 'theme', relayChatThemes),
  'profile-save-disappearing': value => relayApplyContactOption(value, 'disappearing', relayDisappearingOptions),
  'profile-advanced': id => relayProfileView(id, 'Advanced chat privacy', '<p>Advanced chat privacy controls are planned for a future version.</p>'),
  'profile-encryption': id => relayProfileView(id, 'Encryption', '<p>वार्तालाप is a local UI preview. Messages are stored in this browser and end-to-end encryption is not implemented.</p>'),
  'profile-details': relayContactDetails,
  'profile-create-group': newGroup,
  'profile-add-group': relayAddGroupPicker,
  'profile-add-to-group': relayAddGroupMember,
  'profile-share': relayShareContactPicker,
  'profile-share-to-chat': relayShareToChat,
  'profile-favorite': id => {
    const chat = contactChat(id);
    chat.favorite = !chat.favorite;
    saveDemo();
    relayContactListChanged();
    relayShowContactProfile(id, true);
    relayProfileFeedback(chat.favorite ? 'Added to favorites.' : 'Removed from favorites.');
  },
  'profile-export': relayExportChat,
  'profile-clear': id => relayProfileConfirm(id, 'Clear chat', 'Remove all messages from this demo conversation?', 'confirm-clear'),
  'profile-block': id => state.blocked.includes(id) ? actions.unblock(id) :
    relayProfileConfirm(id, 'Block contact', 'This contact will stay in your chat list, and sending them messages will be disabled.', 'confirm-block'),
  'profile-report': relayReportContact
});

formActions['contact-report-form'] = form => {
  const data = new FormData(form);
  const id = data.get('contact');
  const reason = data.get('reason');
  if (!people[id] || !['Spam', 'Harassment', 'Other'].includes(reason)) return;
  contactChat(id).demoReport = {reason, timestamp: Date.now()};
  saveDemo();
  actions[dialog.dataset.chatBack || 'profile-back'](id);
  relayProfileFeedback('Demo report saved on this browser.');
};

dialog.addEventListener('change', event => {
  const toggle = event.target;
  const {contactId, contactToggle: field} = toggle.dataset;
  if (!people[contactId] || !['muted', 'statusMuted'].includes(field)) return;
  contactChat(contactId)[field] = toggle.checked;
  toggle.parentElement.querySelector('.contact-option-value').textContent = toggle.checked ? 'Yes' : 'No';
  saveDemo();
  relayContactListChanged();
});

dialog.addEventListener('close', () => {
  if (dialog.open) return;
  dialog.setAttribute('aria-labelledby', 'dialog-title');
  dialog.classList.remove('contact-dialog');
  if (!contactProfileId) return;
  if ((!isPhoneLayout() || relayAndroidLayout) && state.tab === 'chats' && state.chat === contactProfileId &&
      (document.activeElement === document.body || dialog.contains(document.activeElement))) {
    detail.querySelector('.contact-trigger')?.focus({preventScroll: true});
  }
  contactProfileId = '';
  contactProfileScroll = 0;
});

phoneViewport.addEventListener('change', () => {
  if (desktopPreview || relayAndroidLayout) return;
  syncLayout();
  if (isPhoneLayout()) {
    if (dialog.open && (contactProfileId || dialog.dataset.desktopConversation)) dialog.close();
    if (state.filter.startsWith('list-')) state.filter = 'all';
  }
  if (!relayActiveAccount()) return;
  render({scrollToEnd: false});
});
