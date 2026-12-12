'use strict';

const paths = {
  logo: '<path d="M4 7h11l-3-3m3 3-3 3M20 17H9l3 3m-3-3 3-3"/>',
  newChat: '<path d="M4 4h16v15H8l-4 3z" fill="currentColor"/><path d="M9 12h6m-3-3v6" stroke="var(--accent)" stroke-width="2.4"/>',
  chats: '<path d="M20 16a3 3 0 0 1-3 3H9l-5 3V7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3z"/><path d="M8 9h8m-8 5h5"/>',
  stories: '<circle cx="12" cy="12" r="4"/><path d="M12 2a10 10 0 0 1 8.7 5m.9 5a10 10 0 0 1-5.4 8.9M11 22A10 10 0 0 1 2 12m1.8-5.7A10 10 0 0 1 7 3.3"/>',
  overflow: '<g fill="currentColor" stroke="none"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></g>',
  calls: '<path d="M7.3 3H4.6A1.6 1.6 0 0 0 3 4.7c.6 9 7.3 15.7 16.3 16.3a1.6 1.6 0 0 0 1.7-1.6v-2.7a1.6 1.6 0 0 0-1.2-1.5l-3.2-.8a1.6 1.6 0 0 0-1.5.4l-1.4 1.4a13.5 13.5 0 0 1-5.9-5.9l1.4-1.4a1.6 1.6 0 0 0 .4-1.5l-.8-3.2A1.6 1.6 0 0 0 7.3 3z"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m9 3-.6 2.5-1.5.9-2.5-.7-2 3.5 1.9 1.8v1.9l-1.9 1.8 2 3.5 2.5-.7 1.5.9.6 2.6h4l.7-2.6 1.5-.9 2.5.7 2-3.5-1.9-1.8v-1.9l1.9-1.8-2-3.5-2.5.7-1.5-.9L13 3z" transform="translate(1 0)"/>',
  edit: '<path d="m13 6 5 5M4 20l4.5-1 11-11a2.8 2.8 0 0 0-4-4l-11 11z"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  back: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  video: '<rect x="3" y="6" width="12" height="12" rx="3"/><path d="m15 10 6-3v10l-6-3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  send: '<path d="m4 4 17 8-17 8 3-8zM7 12h14"/>',
  check: '<path d="m4 13 4 4 8-9m-4 9 8-9"/>',
  queued: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  expired: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 4v.1"/>',
  tick: '<path d="m5 12 4 4L19 6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  pin: '<path d="m14 3 7 7-4 1-4 4v4l-8-8h4l4-4zM4 20l4-4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/>',
  mute: '<path d="M3 10v4h4l5 4V6l-5 4zm13 0 5 5m0-5-5 5"/>',
  archive: '<rect x="4" y="4" width="16" height="4" rx="1"/><path d="M5 8v12h14V8m-9 4h4"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/>',
  group: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2m0-15a3 3 0 0 1 0 6m2 2a5 5 0 0 1 4 5v2"/>',
  devices: '<rect x="3" y="4" width="17" height="12" rx="2"/><path d="M8 20h7m-4-4v4"/><rect x="16" y="10" width="6" height="11" rx="1" fill="white"/>',
  person: '<circle cx="12" cy="7.5" r="3.5"/><path d="M5 21v-2a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v2"/>',
  key: '<circle cx="8" cy="10" r="4"/><path d="m11 13 8 8m-3-3 3-3m-1 5 3-3"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
  bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0"/>',
  storage: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4 13h16m-12 3h1"/>',
  access: '<circle cx="12" cy="5" r="2"/><path d="M4 9l8 2 8-2m-8 2v4l-4 6m4-6 4 6"/>',
  globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4 2c-1 .6-1.5 1.2-1.5 2m0 3h.01"/>',
  incoming: '<path d="M18 6 6 18m0-9v9h9"/>',
  outgoing: '<path d="M6 18 18 6m-9 0h9v9"/>'
};

function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
}

const demoPeople = {
  maya: {name: 'Maya Patel', phone: '+1 202-555-0112', photo: '0% 0%', color: '#d4e7df', online: true},
  lucas: {name: 'Lucas Reed', phone: '+1 202-555-0113', photo: '50% 0%', color: '#ece1d6'},
  nina: {name: 'Nina Park', phone: '+1 202-555-0114', bio: 'Usually looking for a good coffee or a new trail.', photo: '0% 50%', color: '#f2dbcd'},
  dev: {name: 'Dev Kapoor', phone: '+1 202-555-0115', photo: '50% 50%', color: '#d6e7fa'},
  elena: {name: 'Elena Brooks', phone: '+1 202-555-0116', bio: '  ', photo: '100% 50%', color: '#eadcf6'},
  zara: {name: 'Zara Thompson', phone: '+1 202-555-0117', photo: '0% 100%', color: '#ece3da'},
  weekend: {name: 'Weekend Plans', group: true, members: ['maya', 'lucas', 'nina'], color: '#e1dcfa'},
  studio: {name: 'Studio Notes', group: true, members: ['dev', 'elena'], color: '#e0efe9'}
};

const people = relayPhoneRegistration ? {} : {...demoPeople};

const initialChats = {
  maya: {pinned: true, time: '10:42 AM', messages: [
    {text: 'Are you free on Saturday? I’m thinking of going up to Cedar Ridge.', time: '10:34 AM'},
    {text: 'I’m in! What time were you thinking?', time: '10:36 AM', sent: true},
    {text: 'This is the trail I was telling you about 🌿', time: '10:39 AM', scene: 'ridge'},
    {text: 'That looks lovely. Want to meet at 4?', time: '10:41 AM', sent: true},
    {text: 'Perfect, see you at 4! ☀️', time: '10:42 AM'}
  ]},
  weekend: {time: '10:18 AM', unread: 2, messages: [{text: 'Nina: I’ll bring something sweet.', time: '10:15 AM'}, {text: 'Lucas: Should we book a table?', time: '10:18 AM'}]},
  lucas: {time: '9:54 AM', unread: 1, messages: [{text: 'I sent you the playlist!', time: '9:54 AM'}]},
  nina: {time: 'Yesterday', messages: [
    {text: 'A little coffee break ☕', scene: 'cafe', imageLabel: 'Coffee and pastry on a café table', time: 'Yesterday'},
    {text: 'https://example.com/cafe-menu', time: 'Yesterday'},
    {text: 'Weekend plans.pdf', file: true, fileType: 'application/pdf', time: 'Yesterday'},
    {text: 'That little café was so good.', time: 'Yesterday'}
  ]},
  dev: {time: 'Yesterday', messages: [{text: 'Thanks, that worked perfectly.', time: 'Yesterday'}]},
  elena: {time: 'Monday', messages: [{text: 'You have to show me the photos.', time: 'Monday'}]},
  zara: {time: 'Monday', messages: [{text: 'Let’s catch up this week.', time: 'Monday'}]},
  studio: {time: 'Sunday', messages: [{text: 'Elena: The new sketches are ready.', time: 'Sunday'}]}
};

const initialStories = [
  {id: 'maya-1', person: 'maya', scene: 'ridge', text: 'Early mornings at Cedar Ridge', time: '25 minutes ago'},
  {id: 'nina-1', person: 'nina', scene: 'cafe', text: 'A very good coffee break', time: '1 hour ago'},
  {id: 'zara-1', person: 'zara', scene: 'sky', text: 'The sky put on a show tonight.', time: 'Yesterday', viewed: true}
];

const initialCalls = [
  {person: 'maya', kind: 'incoming', time: 'Today, 9:20 AM', duration: '4 min'},
  {person: 'lucas', kind: 'missed', time: 'Yesterday, 6:12 PM'},
  {person: 'nina', kind: 'outgoing', time: 'Yesterday, 2:48 PM', duration: '12 min', video: true},
  {person: 'dev', kind: 'incoming', time: 'Monday, 10:06 AM', duration: '2 min'}
];

const settings = {
  profile: {title: 'Profile', icon: 'person', summary: 'Profile name and bio'},
  account: {title: 'Account', icon: 'key', summary: 'Account security and phone number'},
  privacy: {title: 'Privacy', icon: 'lock', summary: 'Blocked contacts, disappearing messages and read receipts', fields: [
    ['Show online status', 'Share online and last seen in direct chats and show when you type'],
    ['Read receipts', 'Share when you’ve read a message']
  ]},
  lists: {title: 'Lists', icon: 'group', summary: 'Organize people and groups'},
  chats: {title: 'Chats', icon: 'chats', summary: 'Chat history, backup and typing', fields: [
    ['Enter to send', 'Send messages with Enter on a physical keyboard']
  ]},
  appearance: {title: 'Appearance', icon: 'palette', summary: 'Chat colors and wallpaper', fields: [
    ['Show message wallpaper', 'Display the dotted background in conversations']
  ]},
  notifications: {title: 'Notifications', icon: 'bell', summary: 'Message and call alerts', fields: [
    ['Message alerts', 'Show alerts for new messages'],
    ['Call alerts', 'Show alerts for incoming calls'],
    ['Show previews', 'Include message text in alerts']
  ]},
  storage: {title: 'Storage and data', icon: 'storage', summary: 'Local media and data preferences', fields: [
    ['Reduced call data', 'Prefer lower data use for calls'],
    ['Auto-download media', 'Download incoming files without tapping Download']
  ]},
  family: {title: 'Parental controls', icon: 'shield', summary: 'Family safety and account controls'},
  accessibility: {title: 'Accessibility', icon: 'access', summary: 'Text size and motion', fields: [
    ['Larger message text', 'Increase the size of text in conversations'],
    ['Reduce motion', 'Avoid animated transitions']
  ]},
  language: {title: 'App language', icon: 'globe', summary: 'Preferred language'},
  help: {title: 'Help and feedback', icon: 'help', summary: 'Help centre and privacy information'},
  invite: {title: 'Invite a friend', icon: 'group', summary: 'Share the desktop app'},
  updates: {title: 'App updates', icon: 'storage', summary: 'Release information'},
  devices: {title: 'Linked devices', icon: 'devices', summary: 'Manage other sessions'}
};

const tabs = [['chats', 'Chats'], ['stories', 'Updates'], ['calls', 'Calls']];
const sidebar = document.querySelector('#sidebar-content');
const navigation = document.querySelector('#navigation');
const mainMenu = document.querySelector('.main-menu');
const detail = document.querySelector('#detail');
const workspace = document.querySelector('#workspace');
const dialog = document.querySelector('#dialog');
const toast = document.querySelector('#toast');
const desktopPreview = document.documentElement.dataset.vartalapPreview === 'desktop' ||
  new URLSearchParams(location.search).get('preview') === 'desktop-profile';
const phoneViewport = matchMedia('(max-width: 768px)');
const isPhoneLayout = () => relayAndroidLayout || (!desktopPreview && phoneViewport.matches);
const root = document.documentElement;

function syncLayout() {
  root.dataset.layout = isPhoneLayout() ? 'phone' : 'desktop';
}

root.classList.toggle('desktop-preview', desktopPreview);
root.classList.toggle('relay-android', relayAndroidLayout);
root.classList.toggle('relay-android-preview', relayAndroidPreview);
mainMenu.querySelector('summary').innerHTML = icon('overflow');
mainMenu.querySelector('.main-menu-items').innerHTML = mainMenuItems();
syncLayout();
let toastTimer;

const state = {};
const demoPreferences = {
  'Enter to send': true, 'Show message wallpaper': true, 'Show online status': true,
  'Read receipts': true, 'Message alerts': true, 'Call alerts': true, 'Auto-download media': false
};

function restoreDemo(saved = {}, resetNavigation = true) {
  if (resetNavigation) clearMessageSelection();
  for (const id of Object.keys({...state.groups, ...state.connectedPeople})) delete people[id];
  Object.assign(state, {
    chats: saved.chats || structuredClone(initialChats),
    stories: saved.stories || structuredClone(initialStories),
    calls: saved.calls || structuredClone(initialCalls),
    groups: saved.groups || {},
    connectedPeople: saved.connectedPeople || {},
    phoneContacts: saved.phoneContacts || [],
    profile: saved.profile || {name: 'Alex Rivera', about: 'Around for a chat'},
    preferences: {...demoPreferences, ...saved.preferences},
    shortcuts: saved.shortcuts || [], blocked: saved.blocked || [], chatLists: saved.chatLists || [],
    reactionOutbox: Array.isArray(saved.reactionOutbox) ? saved.reactionOutbox : [],
    settingsOutbox: saved.settingsOutbox || {},
    language: saved.language || 'English'
  });
  Object.assign(people, relayPhoneRegistration ? {} : demoPeople, state.groups, state.connectedPeople);
  if (resetNavigation) unlockedChat = null;
  if (resetNavigation) Object.assign(state, {
    tab: 'chats', chat: 'maya', story: null, call: null, setting: null, mobileDetail: false,
    filter: 'all', search: '', selected: new Set(), selecting: false
  });
  if (state.filter.startsWith('list-') && !state.chatLists.some(list => list.id === state.filter)) state.filter = 'all';
  const activeChat = state.chats[state.chat];
  if (state.chat && (!activeChat || Boolean(activeChat.archived) !== (state.filter === 'archived'))) {
    state.chat = relayPhoneRegistration ? null : visibleChats()[0]?.[0] || null;
    if (state.tab === 'chats') state.mobileDetail = false;
  }
  if (state.story && !state.stories.some(story => story.id === state.story)) {
    state.story = null;
    if (state.tab === 'stories') state.mobileDetail = false;
  }
  if (state.call !== null && !state.calls[state.call]) {
    state.call = null;
    if (state.tab === 'calls') state.mobileDetail = false;
  }
  for (const id of state.selected) if (!state.chats[id]) state.selected.delete(id);
  if (state.selecting && !state.selected.size) state.selecting = false;
}

function saveDemo(durable = false) {
  const account = relayActiveAccount();
  if (!account) return false;
  const {chats, stories, calls, groups, connectedPeople, phoneContacts, profile, preferences, shortcuts, blocked, chatLists, language, reactionOutbox, settingsOutbox} = state;
  return relayStorage.saveData(account.id, {chats, stories, calls, groups, connectedPeople, phoneContacts, profile, preferences, shortcuts, blocked, chatLists, language, reactionOutbox, settingsOutbox}, durable);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[char]);
}

function initials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
}

function avatar(id) {
  if (id === 'you') return profilePhotoAvatar();
  const peerPhoto = profilePhotoPeerAvatar(id);
  if (peerPhoto) return peerPhoto;
  const person = people[id];
  const visible = person.group ? icon('group') : person.phoneContact ? icon('person') : escapeHtml(initials(person.name));
  return `<span class="avatar ${person.photo ? 'has-photo' : ''}" data-person="${id}" style="--photo:${person.photo || 'center'};--avatar-color:${person.color || '#e8eaff'}" aria-hidden="true">${visible}</span>`;
}

function button(name, label, action, classes = '', value = '') {
  return `<button type="button" class="icon-button ${classes}" data-action="${action}" data-value="${value}" aria-label="${label}" title="${label}">${icon(name)}</button>`;
}

function row({visual, title, subtitle, end = '', action, value, selected = false, pressed}) {
  const chatShortcuts = action === 'chat' ? ' aria-keyshortcuts="Shift+F10 ContextMenu"' : '';
  return `<button type="button" class="list-row${selected ? ' is-selected' : ''}" data-action="${action}" data-value="${value}"${chatShortcuts} ${selected ? 'aria-current="true"' : ''} ${pressed === undefined ? '' : 'aria-pressed="' + pressed + '"'}>
    ${visual}<span class="row-copy"><span class="row-title">${escapeHtml(title)}</span><span class="row-subtitle">${subtitle}</span></span>${end}
  </button>`;
}

function heading(title, actions = '', extra = '') {
  return `<div class="sidebar-header"><div class="heading-line"><h1 tabindex="-1">${title}</h1><div class="heading-actions">${actions}</div></div>${extra}</div>`;
}

function relaySearchPhoneNumber(query) {
  if (!relayPhoneRegistration) return null;
  const digits = relayCompactNumber(query);
  if (/^\d{10}$/.test(digits)) {
    const own = relayActiveAccount()?.number;
    return own ? own.slice(0, -10) + digits : null;
  }
  const full = digits.startsWith('+') ? digits : '+' + digits;
  return /^\+[1-9]\d{10,12}$/.test(full) && relayRegions.some(region => region[2] === full.slice(1, -10))
    ? full : null;
}

function relayPhonePerson(number, ids = Object.keys(state.connectedPeople)) {
  if (!number) return null;
  return ids.find(id => relayNormalizeNumber(people[id]?.phone || '') === number) || null;
}

function visibleChats(phone = relaySearchPhoneNumber(state.search)) {
  const query = state.search.trim().toLowerCase();
  const list = state.chatLists.find(item => item.id === state.filter);
  const phoneMatch = relayPhonePerson(phone, Object.keys(state.chats));
  return Object.entries(state.chats)
    .filter(([id, chat]) => {
      if (id === phoneMatch) return true;
      if (chat.hiddenLocally) return false;
      if (state.filter === 'archived' ? !chat.archived : chat.archived) return false;
      if (state.filter === 'unread' && !chat.unread) return false;
      if (state.filter === 'groups' && !people[id].group) return false;
      if (state.filter === 'businesses' && !people[id].business && !chat.business) return false;
      if (state.filter === 'favorites' && !chat.favorite) return false;
      if (list && !list.chats.includes(id)) return false;
      return !query || people[id].name.toLowerCase().includes(query) ||
        (!chatIsLocked(id) && chat.messages.some(message => message.text.toLowerCase().includes(query)));
    })
    .sort(([left, a], [right, b]) => Number(right === phoneMatch) - Number(left === phoneMatch) ||
      Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || (b.updated || 0) - (a.updated || 0));
}

function chatRows() {
  const number = relaySearchPhoneNumber(state.search);
  const rows = visibleChats(number).map(([id, chat]) => {
    const chosen = state.selected.has(id);
    const flags = [chat.pinned && 'pin', chat.muted && 'mute', chat.favorite && 'star'].filter(Boolean);
    const end = `<span class="row-end"><span class="${chat.unread ? 'unread-time' : ''}">${escapeHtml(chat.time || '')}</span><span class="row-flags">${flags.map(icon).join('')}${chat.unread ? `<span class="badge">${chat.unread}</span>` : ''}</span></span>`;
    const title = people[id].name;
    const last = chat.messages.at(-1);
    const preview = relayChatExpiryPending(id) ? icon('timer') + '<span>Checking timer…</span>' :
      chat.lock ? icon('lock') + '<span>Locked chat</span>' :
      (last ? relayLiveDeliveryLabel(last) : '') + '<span>' + escapeHtml(last ? relayChatPreviewText(last) : 'No messages yet') + '</span>';
    const typing = typingPreview(id);
    const visual = `<span class="avatar-wrap">${avatar(id)}${chosen ? `<span class="selection-check">${icon('tick')}</span>` : ''}</span>`;
    const selectButton = isPhoneLayout() || state.selecting ? '' : button('more', 'Select chat', 'select-chat', 'plain row-more', id);
    return `<div class="chat-row${chosen ? ' chosen' : ''}">${row({visual, title, subtitle: preview + typing, end, action: 'chat', value: id, selected: !state.selecting && state.chat === id, pressed: state.selecting ? chosen : undefined})}${selectButton}</div>`;
  });
  if (number && !state.selecting && relayActiveAccount()?.number !== number &&
      !relayPhonePerson(number, Object.keys(state.chats))) {
    const contact = relayPhonePerson(number);
    rows.unshift(row({
      visual: contact ? avatar(contact) : `<span class="avatar" aria-hidden="true">${icon('person')}</span>`,
      title: contact ? people[contact].name : number,
      subtitle: contact ? escapeHtml(number) + ' · Find registered account' : 'Find registered account',
      action: 'chat-by-number',
      value: number
    }));
  }
  const archived = Object.values(state.chats).filter(chat => chat.archived).length;
  const archive = !state.selecting && !state.search && (state.filter === 'archived' || (archived && state.filter === 'all'))
    ? `<button type="button" class="archive-row" data-action="filter" data-value="${state.filter === 'archived' ? 'all' : 'archived'}" aria-pressed="${state.filter === 'archived'}">
        ${icon(state.filter === 'archived' ? 'back' : 'archive')}Archived<span>${archived}</span></button>` : '';
  if (rows.length) return archive + rows.join('');
  if (state.search || state.filter !== 'all') return archive + '<p class="empty-list">No matching chats.</p>';
  return archive + `<div class="empty-chats">${icon('chats')}<strong>Start a conversation</strong>
    <p>Search for a phone number or tap New chat.</p>
    <button type="button" class="text-button" data-action="compose">New chat</button></div>`;
}

function selectionToolbar() {
  const chats = [...state.selected].map(id => state.chats[id]);
  const all = key => chats.every(chat => chat[key]);
  const quickActions = `
    ${button('pin', all('pinned') ? 'Unpin' : 'Pin', 'pin', 'plain')}
    ${button('trash', 'Delete', 'delete-chat', 'plain')}
    ${button('mute', all('muted') ? 'Unmute' : 'Mute', 'mute', 'plain')}
    ${button('archive', all('archived') ? 'Unarchive' : 'Archive', 'archive', 'plain')}`;
  return `<div class="selection-toolbar" aria-label="Chat selection toolbar">
    ${button('back', 'Exit selection', 'exit-selection', 'plain')}
    <strong aria-label="${chats.length} selected">${chats.length}</strong>
    <div class="android-selection-quick">${quickActions}</div>
    <div class="android-chat-action-anchor">
      <button class="icon-button plain" type="button" data-action="selection-menu" aria-label="More chat actions"
        aria-controls="android-selection-actions" aria-expanded="false">${icon('overflow')}</button>
      <div class="android-chat-actions android-selection-actions" id="android-selection-actions" role="group" aria-label="Chat actions" hidden>
        ${chatActionItems([...state.selected], true)}
      </div>
    </div>
  </div>`;
}

function desktopSettingsOpen() {
  return !isPhoneLayout() && state.tab === 'settings';
}

function storyPostingTime(story) {
  if (!Number.isFinite(story.postedAt)) return story.time;
  const posted = new Date(story.postedAt);
  const today = posted.toDateString() === new Date().toDateString();
  return new Intl.DateTimeFormat(undefined, {
    timeStyle: 'short', ...(today ? {} : {dateStyle: 'medium'})
  }).format(posted);
}

function groupStoryRows(stories) {
  const groups = new Map();
  for (const story of stories) {
    if (!groups.has(story.person)) groups.set(story.person, []);
    groups.get(story.person).push(story);
  }
  return [...groups.values()].map(items => {
    const ordered = [...items].reverse();
    return {
      story: ordered.find(item => !item.viewed) || ordered[0],
      latest: items[0],
      viewed: items.every(item => item.viewed),
      selected: items.some(item => item.id === state.story)
    };
  });
}

function storySequence(story) {
  const visible = state.stories.filter(item => item.person === 'you' ||
    (!state.blocked.includes(item.person) && !chatIsLocked(item.person)));
  return relayAndroidLayout ? visible.filter(item => item.person === story.person).reverse() : visible;
}

function updateUnreadBadge() {
  const tab = navigation.querySelector('[data-tab="chats"] .nav-icon');
  if (!tab) return;
  const count = Object.values(state.chats).filter(chat => chat.unread && !chat.archived).length;
  tab.querySelector('.badge')?.remove();
  if (count) tab.insertAdjacentHTML('beforeend', `<span class="badge" aria-label="${count} unread chats">${count > 99 ? '99+' : count}</span>`);
}

function renderSidebar() {
  const oldSearch = sidebar.querySelector('#search');
  const focused = oldSearch && document.activeElement === oldSearch;
  const filterOffset = sidebar.querySelector('.filters')?.scrollLeft || 0;
  const listOffset = sidebar.querySelector('#chat-list')?.scrollTop || 0;
  updateUnreadBadge();
  sidebar.dataset.tab = desktopSettingsOpen() ? 'chats' : state.tab;
  if (sidebar.dataset.tab === 'chats') {
    const searchLabel = relayPhoneRegistration ? 'Search chats or phone number' : 'Search chats';
    const search = `<label class="search-box">${icon('search')}<input id="search" type="search" aria-label="${searchLabel}" placeholder="${searchLabel}" value="${escapeHtml(state.search)}"></label>`;
    const unread = Object.values(state.chats).filter(chat => chat.unread && !chat.archived).length;
    const filters = [['all', 'All'], ['unread', unread ? 'Unread ' + unread : 'Unread'], ['businesses', 'Businesses'],
      ['favorites', 'Favourites'], ['groups', 'Groups'], ...state.chatLists.map(list => [list.id, list.name])];
    const filterButton = ([id, label]) => `<button type="button" class="filter" data-action="filter" data-value="${id}" aria-pressed="${state.filter === id}">${escapeHtml(label)}</button>`;
    const compose = button(isPhoneLayout() ? 'newChat' : 'edit', 'New chat', 'compose', 'primary new-chat');
    const chatHeader = isPhoneLayout()
      ? `<div class="chat-search">${search}</div>`
      : heading('Chats', compose, search);
    const androidSelection = isPhoneLayout() && state.selecting;
    sidebar.innerHTML = `${state.selecting ? selectionToolbar() : chatHeader}
      ${androidSelection ? `<div class="android-selection-search">${search}</div>` :
        `<div class="filters" aria-label="Chat filters">${filters.map(filterButton).join('')}</div>`}
      <div class="list" id="chat-list">${chatRows()}</div>
      ${isPhoneLayout() && !state.selecting ? compose : ''}`;
    if (filterOffset && sidebar.querySelector('.filters')) sidebar.querySelector('.filters').scrollLeft = filterOffset;
    sidebar.querySelector('#chat-list').scrollTop = listOffset;
    const searchField = sidebar.querySelector('#search');
    if (focused && searchField) {
      searchField.focus({preventScroll:true});
      searchField.setSelectionRange(oldSearch.selectionStart,oldSearch.selectionEnd);
    }
  } else if (state.tab === 'stories') {
    const visible = state.stories.filter(item => item.person === 'you' ||
      (!state.blocked.includes(item.person) && !chatIsLocked(item.person)));
    const stories = relayAndroidLayout ? groupStoryRows(visible) :
      visible.map(story => ({story, latest: story, viewed: story.viewed, selected: state.story === story.id}));
    const own = stories.filter(({story}) => story.person === 'you');
    const contacts = stories.filter(({story}) => story.person !== 'you');
    const isMuted = ({story}) => (!isPhoneLayout() || relayAndroidLayout) && state.chats[story.person]?.statusMuted;
    const muted = contacts.filter(isMuted);
    const recent = contacts.filter(story => !story.viewed && !isMuted(story));
    const viewed = contacts.filter(story => story.viewed && !isMuted(story));
    const storyRows = entries => entries.map(({story, latest, viewed, selected}) => row({
      visual: `<span class="ring ${viewed ? 'viewed' : ''}">${avatar(story.person)}</span>`,
      title: story.person === 'you' ? 'Your story' : people[story.person].name,
      subtitle: relayAndroidLayout ? '' : `<span>${escapeHtml(storyPostingTime(latest))}</span>`,
      end: relayAndroidLayout ? `<span class="story-row-time">${escapeHtml(storyPostingTime(latest))}</span>` : '',
      action: 'story', value: story.id, selected
    })).join('');
    const section = (list, label) => list.length ? `<h2 class="list-label">${label}</h2>` + storyRows(list) : '';
    sidebar.innerHTML = `${heading('Updates', button('plus', 'Add story', 'add-story', 'primary'))}
      <div class="list${relayAndroidLayout ? ' story-list' : ''}">
        ${own.length ? storyRows(own) : row({visual: `<span class="status-icon">${icon('plus')}</span>`, title: 'Your story', subtitle: '<span>Share a status update</span>', action: 'add-story', value: ''})}
        ${section(recent, 'Recent updates')}
        ${section(viewed, 'Viewed updates')}
        ${section(muted, 'Muted updates')}
      </div>`;
  } else if (state.tab === 'calls') {
    sidebar.innerHTML = `${heading('Calls', button('plus', 'New call', 'new-call', 'primary'))}<div class="list"><h2 class="list-label">Recent calls</h2>${state.calls.map((call, i) => row({
      visual: avatar(call.person), title: people[call.person].name,
      subtitle: `${icon(call.kind === 'outgoing' ? 'outgoing' : 'incoming')}<span class="${call.kind === 'missed' ? 'missed' : ''}">${escapeHtml(call.time)}${call.kind === 'missed' ? ' · Missed' : ''}</span>`,
      end: `<span class="chevron">${icon(call.video ? 'video' : 'calls')}</span>`, action: 'call-details', value: i, selected: state.call === i
    })).join('') || '<p class="empty-list">Your recent calls will appear here.</p>'}</div>`;
  } else {
    sidebar.innerHTML = `${heading('Settings')}<div class="list"></div>`;
  }
}

function settingsRows() {
  const username = relayActiveAccount()?.username;
  const name = relayPhoneRegistration ? state.profile.name : username ? '@' + username : state.profile.name;
  const profileName = relayPhoneRegistration ? relayDisplayProfileName() : '';
  const sections = [
    ['Your account', ['account', 'privacy', 'lists']],
    ['Make it yours', ['chats', 'appearance', 'notifications', 'storage', 'family', 'accessibility', 'language']],
    ['Help and sharing', ['help', 'invite', 'updates']]
  ];
  return `<div class="settings-profile">
    <button type="button" class="profile-photo-trigger" data-action="setting" data-value="profile" aria-label="Open your profile">${avatar('you')}</button><div class="settings-profile-text"><strong>${escapeHtml(name)}</strong>
    ${profileName ? `<p>${escapeHtml(profileName)}</p>` : ''}
    ${state.profile.about ? `<p>${escapeHtml(state.profile.about)}</p>` : ''}</div>
    ${button('edit','Edit profile','setting','plain','profile')}</div>
    <label class="search-box settings-search">${icon('search')}<input id="search-settings" type="search" aria-label="Search settings" placeholder="Search settings"></label>
    ${sections.map(([title, ids]) => `<section class="settings-section"><h3>${title}</h3>${ids.map(id => {
      const item = settings[id];
      return row({
        visual: `<span class="setting-icon">${icon(item.icon)}</span>`, title: item.title, subtitle: `<span>${item.summary}</span>`,
        end: `<span class="chevron">${icon('next')}</span>`, action: 'setting', value: id
      });
    }).join('')}</section>`).join('')}
    <p class="empty-list settings-no-results" hidden>No matching settings.</p>`;
}

function settingsHeader(title, action, label) {
  return `<header class="detail-header">${button('back',label,action,'plain')}<div class="detail-heading"><h2>${escapeHtml(title)}</h2></div></header>`;
}

function settingsChatChooser(title, action) {
  const chats = Object.keys(state.chats).filter(id => people[id] && !state.chats[id].hiddenLocally && !state.chats[id].lock);
  showDialog(title, chats.map(id => row({visual:avatar(id),title:people[id].name,
    subtitle:action === 'profile-disappearing' ? relayDisappearingLabels[relayChatTimerOption(id)] : '',
    action,value:id})).join('') || '<p>No eligible chats on this device.</p>');
}

function header(title, subtitle = '', visual = '', actions = '', contactId = '') {
  const name = escapeHtml(title);
  const heading = `<div class="detail-heading"><h2>${name}</h2>${subtitle}</div>`;
  let identity = visual + heading;
  if (contactId) {
    const online = people[contactId].online;
    const presence = relayPhoneRegistration && state.chats[contactId]?.liveTopic
      ? `<span class="contact-subtitle" data-contact-presence="${contactId}" aria-live="polite">${escapeHtml(relayPresenceLabel(contactId))}</span>`
      : `<span class="contact-subtitle ${online ? 'online' : ''}">${online ? 'Online' : 'Contact'}</span>`;
    identity = `<h2 class="contact-trigger-heading">
      <button class="contact-trigger" type="button" data-action="contact" data-value="${contactId}" aria-haspopup="dialog"
        aria-label="View contact profile for ${name}">${visual}
        <span class="detail-heading"><strong class="contact-name${people[contactId]?.phone === title ? ' number-name' : ''}">${name}</strong>
          ${presence}
        </span>
      </button></h2><div class="contact-static">${visual}${heading}</div>`;
  }
  return `<header class="detail-header">${button('back', 'Back', 'back', 'mobile-back plain')}${identity}<div class="detail-actions">${actions}</div></header>`;
}

function emptyPanel(name, title, description) {
  return `<div class="empty-panel"><div class="empty-inner"><span class="status-icon">${icon(name)}</span><h2>${title}</h2><p>${description}</p></div></div>`;
}

function messageText(text) {
  // Make explicit links useful without leaking conversations to a preview service.
  if (/^https?:\/\/[^\s]+$/i.test(text)) {
    try {
      const url = new URL(text);
      if (!url.username && !url.password) return relayVideoLinkCard(url) || `<a class="chat-link" href="${escapeHtml(url.href)}" rel="noopener noreferrer" target="_blank">
        <strong>${escapeHtml(url.hostname)}</strong><span>${escapeHtml(text)}</span></a>`;
    } catch { /* Keep invalid links as ordinary text. */ }
  }
  return `<p>${escapeHtml(text)}</p>`;
}

function isSingleEmojiMessage(value) {
  if (typeof value !== 'string') return false;
  // Match one whole emoji, including flags, keycaps, skin tones and joined sequences.
  return /^(?:[0-9#*]\uFE0F?\u20E3|\p{Regional_Indicator}{2}|(?:(?![©®™])\p{Extended_Pictographic}\uFE0F?|[©®™]\uFE0F)\p{Emoji_Modifier}?(?:[\u{E0020}-\u{E007E}]+\u{E007F})?(?:\u200D\p{Extended_Pictographic}\uFE0F?\p{Emoji_Modifier}?)*)$/u.test(value.trim());
}

function messageMarkup(message, id, index, albumTile = false, more = 0) {
  const singleEmoji = !message.media && !message.scene && !message.file && !message.contactId && isSingleEmojiMessage(message.text);
  const art = message.media?.kind === 'sticker' || message.media?.kind === 'gif' || singleEmoji;
  const picture = message.scene ? `<span class="message-image scene scene-${message.scene}" role="img" aria-label="${escapeHtml(message.imageLabel || 'Sunrise over Cedar Ridge')}"></span>` : '';
  const attachment = message.file ? '<span class="file-label">Attachment</span>' : '';
  const shared = message.contactId && people[message.contactId] ? `<button class="shared-contact" type="button"
    data-action="contact" data-value="${message.contactId}" aria-haspopup="dialog">
    ${avatar(message.contactId)}<span><strong>${escapeHtml(people[message.contactId].name)}</strong><small>Shared contact</small></span>
  </button>` : '';
  const selected = messageIsSelected(message,id);
  const visual = relayIsVisualMedia(message.media) && message.media.key;
  const mediaCard = visual || !message.media && relayIsVideoLinkMessage(message.text);
  return `<article class="message${message.sent ? ' sent' : ''}${art ? ' message-art' : ''}${singleEmoji ? ' message-emoji' : ''}${mediaCard ? ' media-card' : ''}${albumTile ? ' media-album-tile' : ''}${selected ? ' is-message-selected' : ''}" data-message="${index}" data-chat-id="${id}" tabindex="0" aria-keyshortcuts="Shift+F10"${selected ? ' aria-current="true"' : ''}>
    ${picture}${attachment}${shared || (message.media ? relayComposerMessage(message, index, more) : messageText(message.text))}
    ${albumTile ? '' : `${message.liveId && !message.sent && people[id].group ? `<span class="file-label">${escapeHtml(relayLiveSenderLabel(message))}</span>` : ''}
    ${visual ? relayMediaCardFooter(message) : relayMessageTime(message)}
    ${message.media || /^https?:/.test(message.text) ? button('forward','Forward message','forward','forward-message',index) : ''}
    <button type="button" class="message-star" data-action="star-message" data-value="${index}" aria-label="${message.starred ? 'Unstar message' : 'Star message'}" aria-pressed="${Boolean(message.starred)}">${icon('star')}</button>`}
    ${relayReactionBadges(message,index)}
  </article>`;
}

function relayMessageTime(message, status = message) {
  return `<time>${message.starred ? icon('star') : ''}${escapeHtml(message.time)}${message.sent && !message.liveId ? icon('check') : ''}${relayLiveDeliveryLabel(status)}</time>`;
}

function conversation() {
  const id = state.chat;
  const chat = state.chats[id];
  if (relayChatExpiryPending(id)) return emptyPanel('timer', 'Checking the chat timer', 'Connect to update the conversation.');
  if (chatIsLocked(id)) return emptyPanel('lock', 'Locked chat', 'Select the chat and enter its PIN to open it.');
  if (!chat) return emptyPanel('chats', 'Your conversations', 'Choose a chat or start a new one.');
  const person = people[id];
  const livePresence = relayPhoneRegistration && chat.liveTopic;
  const subtitle = livePresence ? relayPresenceLabel(id) : person.group ? 'Group chat' : person.online ? 'Online' : 'Contact';
  const selection = activeSelectedMessages(id);
  const title = selection.length ? renderMessageSelectionHeader(selection) : header(person.name, livePresence ? `<p data-contact-presence="${id}" aria-live="polite">${escapeHtml(subtitle)}</p>`
    : `<p class="${person.online ? 'online' : ''}">${subtitle}</p>`, avatar(id),
    (person.group || (chat.liveTopic && !relayPhoneRegistration) ? '' : button('video', 'Video call', 'start-video', 'plain', id) + button('calls', 'Voice call', 'start-call', 'plain', id)) +
    (isPhoneLayout() || chat.liveTopic ? androidChatActions(id) : button('more', 'Conversation actions', 'chat-menu', 'plain', id)), person.group ? '' : id);
  let previousDay;
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const messages = relayMediaCards(chat.messages).map(entries => {
    const {message, index} = entries[0];
    const date = new Date(message.createdAt || 0);
    const day = !message.createdAt ? (['Yesterday','Monday','Sunday'].includes(message.time) ? message.time : 'Today')
      : date.toDateString() === today.toDateString() ? 'Today'
      : date.toDateString() === yesterday.toDateString() ? 'Yesterday'
      : date.toLocaleDateString(undefined, {day:'numeric', month:'short', year:'numeric'});
    const separator = previousDay === day ? '' : '<div class="day-marker">' + escapeHtml(day) + '</div>';
    previousDay = day;
    return separator + (entries.length === 1 ? messageMarkup(message, id, index) : relayAlbumMarkup(entries, id));
  }).join('') || '<p class="empty-list">No messages yet.</p>';
  const notice = chat.liveTopic ? relayChatNotice(id) : '';
  return `${title}${selection.length ? '' : relaySharedTimerNotice(id) + renderPinnedMessages(chat)}<div data-chat-theme="${relayChatTheme(chat)}" class="message-scroll ${state.preferences['Show message wallpaper'] ? '' : 'no-wallpaper'} ${state.preferences['Larger message text'] ? 'large-text' : ''}"><div class="message-stack">${notice}${messages}${relayPendingFileRows(id)}</div></div>
    ${state.blocked.includes(id) ? '<div class="composer blocked-note">You blocked this contact. Use conversation actions to unblock.</div>' : chat.liveTopic ? relayLiveComposer(id) : relayAndroidComposer()}
  `;
}

function storyViewer() {
  const story = state.stories.find(item => item.id === state.story);
  if (!story || !storySequence(story).includes(story)) return emptyPanel('stories', 'Updates', 'Choose an update to view it.');
  const sequence = storySequence(story);
  const index = sequence.indexOf(story);
  const name = story.person === 'you' ? 'Your story' : people[story.person].name;
  return `${header(name, `<p>${escapeHtml(storyPostingTime(story))}</p>`, avatar(story.person), story.person === 'you' ? button('trash', relayPhoneRegistration ? 'Remove from this device' : 'Delete story', 'delete-story', 'plain') : '')}
    <div class="story-stage"><div class="story scene scene-${story.scene}" aria-label="Story viewer">
      <div class="story-indicators" aria-hidden="true">${sequence.map((_, i) => `<span class="${i === index ? 'current' : ''}"></span>`).join('')}</div>
      <div class="story-controls">
        ${index > 0 ? button('back', 'Previous story', 'relative-story', '', '-1') : '<span></span>'}
        ${index < sequence.length - 1 ? button('next', 'Next story', 'relative-story', '', '1') : '<span></span>'}
      </div>
      <p class="story-caption">${escapeHtml(story.text)}</p>
    </div></div>`;
}

function callDetails() {
  const call = state.calls[state.call];
  if (!call) return emptyPanel('calls', 'Call history', 'Select a call to see its details.');
  const displayKind = {missed: 'Missed', incoming: 'Incoming', outgoing: 'Outgoing'}[call.kind];
  return `${header('Call details')}<div class="information"><div class="info-inner">
    ${avatar(call.person)}<h2>${escapeHtml(people[call.person].name)}</h2>
    <p>${displayKind} ${call.video ? 'video' : 'voice'} call · ${escapeHtml(call.time)}${call.duration ? ' · ' + escapeHtml(call.duration) : ''}</p>
    <button class="primary-button" type="button" data-action="${call.video ? 'start-video' : 'start-call'}" data-value="${call.person}">${icon(call.video ? 'video' : 'calls')}Call back</button>
  </div></div>`;
}

function settingDetail() {
  const item = settings[state.setting];
  if (!item) return `${settingsHeader('Settings','desktop-settings-close','Return to Chats')}<div class="settings-pane settings-index"><div class="settings-card desktop-settings-list">${settingsRows()}</div></div>`;
  let body = '';
  if (state.setting === 'profile') {
    const username = relayActiveAccount()?.username;
    body = `<div class="info-inner profile-form"><div class="profile-photo-editor">${avatar('you')}
      ${relayPhoneRegistration ? button('edit','Change profile photo','profile-photo-source','primary profile-photo-pencil') : ''}</div><form id="profile-form">
      ${relayPhoneRegistration ? `<p class="account-number">${escapeHtml(state.profile.name)}</p>` : ''}
      ${!relayPhoneRegistration && username ? `<label>Profile name<input class="text-field" name="username" value="${escapeHtml(username)}"
        maxlength="24" autocomplete="username" autocapitalize="none" spellcheck="false" required></label>
        <label>Bio<input class="text-field" name="about" value="${escapeHtml(state.profile.about)}" maxlength="100"></label>
        <p class="auth-feedback" role="alert"></p>` : [
          relayProfileField('name', relayPhoneRegistration ? relayDisplayProfileName() : state.profile.name),
          relayProfileField('about', state.profile.about)
        ].join('')}
      <button class="primary-button" type="submit">Save profile</button>
    </form></div>`;
  } else if (state.setting === 'language') {
    body = '<div class="setting-option"><span><strong>Interface language</strong><small>English is available in this build.</small></span><span>English</span></div>';
  } else if (state.setting === 'account') {
    body = relayAccountSettings() + (relayPhoneRegistration ? `
      <details class="help-item"><summary>Account security</summary><p>Your account key is saved on this device. Phone number ownership is currently unverified.</p></details>
      <details class="help-item"><summary>Change number</summary><p>Changing a registered number is unavailable in this build.</p></details>` : '');
  } else if (state.setting === 'lists') {
    body = `<button type="button" class="primary-button" data-action="settings-edit-list">New list</button>
      ${state.chatLists.map(list => row({visual:`<span class="setting-icon">${icon('group')}</span>`,title:list.name,
        subtitle:`${list.chats.length} chats`, action:'settings-edit-list',value:list.id,end:icon('next')})).join('') ||
      '<p class="setting-description">Create a list to filter your direct and group chats.</p>'}`;
  } else if (state.setting === 'family') {
    body = '<p class="setting-description">Family supervision is unavailable in this build. Privacy settings include controls for blocking contacts and read receipts.</p>';
  } else if (state.setting === 'invite') {
    body = '<p class="setting-description">Share the Vartalap desktop app with a friend.</p><button class="primary-button" data-action="settings-invite" type="button">Share app link</button>';
  } else if (state.setting === 'updates') {
    body = '<p class="setting-description">Desktop updates load when you reopen the website or refresh this tab. Android test builds are distributed through the project release.</p><a class="text-button" href="https://github.com/lifeandtales/whatsapp-alternative/releases" target="_blank" rel="noopener noreferrer">View release notes on GitHub</a>';
  } else if (state.setting === 'devices') {
    body = relayDeviceSettings();
  } else if (state.setting === 'help') {
    body = `<details class="help-item"><summary>How do I select a chat?</summary><p>Press and hold a chat, right-click it, or choose its selection button.</p></details>
      <details class="help-item"><summary>Privacy and storage</summary><p>Chat history stays on this device. Attachment downloads and chat exports can create copies outside the app.</p></details>
      <details class="help-item"><summary>About वार्तालाप</summary><p>${relayPhoneRegistration ? 'Chats stay on your device. Encrypted messages wait up to seven days for delivery. A clock means queued, one tick means sent, two mean delivered and blue ticks mean read.' : 'वार्तालाप is a messaging UI preview.'}</p></details>`;
  } else {
    const unsupported = ['Message alerts', 'Show previews', 'Reduced call data'];
    body = item.fields.filter(([label]) => !relayPhoneRegistration || !unsupported.includes(label))
      .map(([label, description]) => `<label class="setting-option"><span><strong>${label}</strong><small>${label === 'Call alerts' && relayPhoneRegistration ? 'Show incoming calls while the app is open' : description}</small></span><input class="switch" type="checkbox" role="switch" data-preference="${label}" ${state.preferences[label] ? 'checked' : ''}></label>`).join('');
    if (state.setting === 'privacy') {
      const blocked = state.blocked;
      body += `<h3 class="list-label">Blocked contacts</h3>${blocked.length ? blocked.map(id => `<div class="setting-option"><span>${escapeHtml(people[id].name)}</span><button class="text-button" type="button" data-action="unblock" data-value="${id}">Unblock</button></div>`).join('') : '<p class="setting-description">No blocked contacts.</p>'}`;
      body += `<button type="button" class="setting-option settings-action" data-action="settings-disappearing"><span><strong>Disappearing messages</strong><small>Choose a timer for a conversation</small></span>${icon('next')}</button>`;
    }
    if (state.setting === 'chats') {
      body += `<button type="button" class="setting-option settings-action" data-action="settings-history"><span><strong>Chat history</strong><small>Export a text transcript</small></span>${icon('next')}</button>
        <details class="help-item"><summary>Chat backup</summary><p>Cloud backup and restore are unavailable. An exported transcript is a separate readable copy of the chat and cannot restore your account or attachment history.</p></details>`;
    }
    if (state.setting === 'appearance') {
      const current = state.preferences['Chat color'] || 'relay';
      body += `<fieldset class="settings-colors"><legend>Default chat color</legend>${Object.entries(relayChatThemes).map(([key,label]) =>
        `<label class="setting-option"><span class="theme-swatch" data-chat-theme="${key}"></span><span>${label}</span>
        <input type="radio" name="settings-color" value="${key}" ${key === current ? 'checked' : ''}></label>`).join('')}</fieldset>`;
    }
    if (state.setting === 'storage') {
      const count = Object.values(state.chats).reduce((total, chat) =>
        total + chat.messages.filter(message => message.file || message.scene || message.media?.key || message.media?.kind === 'gif').length, 0);
      body += `<p class="setting-description">${count} media items. ${relayAndroidApp
        ? 'Chats and attachments are stored privately on this device. Uninstalling वार्तालाप or clearing app data removes them.'
        : relayPhoneRegistration ? 'Chats and media are stored in this browser.' : 'Demo chats and media are stored in this browser.'}</p>`;
    }
  }
  return `${settingsHeader(item.title,'desktop-settings-index','Back to Settings')}<div class="settings-pane"><div class="settings-card">${body}</div></div>`;
}

function renderDetail(scrollToEnd = true) {
  closeReactionPicker();
  const previous = detail.querySelector('#message');
  const draft = previous?.value;
  const chat = previous?.form.dataset.composerChat;
  const wasTyping = previous && document.activeElement === previous;
  const scrollTop = detail.querySelector('.message-scroll')?.scrollTop;
  const views = {chats: conversation, stories: storyViewer, calls: callDetails, settings: settingDetail};
  const profileDraft = detail.querySelector('#profile-form');
  const profileFocus = profileDraft?.contains(document.activeElement) ? document.activeElement.name : '';
  detail.innerHTML = views[state.tab]();
  if (profileDraft) relayRestoreProfileDraft(profileDraft, profileFocus);
  const scroll = detail.querySelector('.message-scroll');
  if (scroll) scroll.scrollTop = scrollToEnd ? scroll.scrollHeight : (scrollTop || 0);
  const composer = detail.querySelector('#message');
  if (draft && composer && composer.form.dataset.composerChat === chat) {
    composer.value = draft;
    composer.setSelectionRange(previous.selectionStart, previous.selectionEnd, previous.selectionDirection);
    composer.dispatchEvent(new Event('input', {bubbles: true}));
  }
  if (wasTyping && composer?.form.dataset.composerChat === chat) composer.focus({preventScroll: true});
  relayLoadChatMedia(detail);
  relayLoadYouTubeTitles(detail);
  animateSentMessage();
  if (relayPhoneRegistration) relayObserveReadMessages();
}

function render({keepScroll = true, scrollToEnd = true} = {}) {
  relayScheduleExpiry();
  const lastScroll = keepScroll ? sidebar.querySelector('.list')?.scrollTop : 0;
  workspace.classList.toggle('mobile-detail', state.mobileDetail);
  document.body.classList.toggle('reduce-motion', Boolean(state.preferences['Reduce motion']));
  renderSidebar();
  if (lastScroll) sidebar.querySelector('.list').scrollTop = lastScroll;
  const activeTab = desktopSettingsOpen() ? 'chats' : state.tab;
  navigation.innerHTML = tabs.map(([id, name]) =>
    `<button type="button" class="nav-button" data-tab="${id}" ${activeTab === id ? 'aria-current="page"' : ''}>
      <span class="nav-icon">${icon(id)}</span>${name}</button>`).join('');
  updateUnreadBadge();
  renderDetail(scrollToEnd);
  renderConversationSearchResults();
}

function announce(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toastTimer = setTimeout(() => { toast.textContent = ''; }, 2800);
}

function showDialog(title, body) {
  dialog.classList.remove('contact-dialog', 'conversation-menu');
  delete dialog.dataset.chatSubview;
  delete dialog.dataset.chatBack;
  delete dialog.dataset.desktopConversation;
  dialog.setAttribute('aria-labelledby', 'dialog-title');
  dialog.scrollTop = 0;
  dialog.innerHTML = `<div class="dialog-header"><h2 id="dialog-title">${escapeHtml(title)}</h2>${button('close', 'Close', 'close-dialog', 'plain')}</div><div class="dialog-body">${body}</div>`;
  if (!dialog.open) dialog.showModal();
}

function menuItem(label, action, value = '', glyph = '') {
  return `<button class="menu-item" type="button" data-action="${action}" data-value="${value}">${glyph ? icon(glyph) : ''}<span>${escapeHtml(label)}</span></button>`;
}

function mainMenuItems() {
  return [
    menuItem('New group', 'new-group', '', 'group'),
    menuItem('Starred messages', 'starred', '', 'star'),
    menuItem('Chat shortcuts', 'shortcuts', '', 'pin'),
    menuItem('Settings', 'menu-setting', '', 'settings')
  ].join('');
}

function openTab(tab) {
  const previousTab = tabs.findIndex(([key]) => key === state.tab);
  const nextTab = tabs.findIndex(([key]) => key === tab);
  const slide = !state.mobileDetail && previousTab >= 0 && nextTab >= 0 && previousTab !== nextTab;
  clearMessageSelection();
  relayStopTyping();
  unlockedChat = null;
  if (state.tab !== tab) {
    state.search = '';
    state.selecting = false;
    state.selected.clear();
  }
  state.tab = tab;
  if (tab === 'settings') state.setting = null;
  state.mobileDetail = tab === 'settings';
  render({keepScroll: false});
  if (slide) slidePhonePane(sidebar, Math.sign(nextTab - previousTab));
}

function openChat(id) {
  if (chatIsLocked(id)) return promptChatLock(id, 'open');
  const opening = !state.mobileDetail;
  clearMessageSelection();
  if (state.chat !== id) relayStopTyping();
  unlockedChat = state.chats[id]?.lock ? id : null;
  state.tab = 'chats';
  state.chat = id;
  if (relayPhoneRegistration) relayOpenedRoom = id;
  state.mobileDetail = true;
  state.chats[id] ||= {messages: []};
  delete state.chats[id].hiddenLocally;
  state.chats[id].unread = 0;
  saveDemo();
  render();
  if (opening) slidePhonePane(detail, 1);
  if (state.chats[id].liveTopic) {
    relayUpdateLiveStatus();
    relayRefreshPhonePresence();
  }
}

function openSetting(id) {
  clearMessageSelection();
  relayStopTyping();
  unlockedChat = null;
  state.tab = 'settings';
  state.setting = id;
  state.mobileDetail = true;
  state.selecting = false;
  state.selected.clear();
  render({keepScroll: false});
}

function openStory(id) {
  const story = state.stories.find(item => item.id === id);
  if (!story) return;
  story.viewed = true;
  state.story = id;
  state.mobileDetail = true;
  saveDemo();
  render();
}

function chooseChat(id) {
  state.selecting = true;
  if (state.selected.has(id)) state.selected.delete(id);
  else state.selected.add(id);
  state.selecting = state.selected.size > 0;
  render({scrollToEnd: false});
  const action = relayAndroidLayout ? 'chat' : 'select-chat';
  const next = state.selecting ? sidebar.querySelector('[data-action="exit-selection"]') :
    sidebar.querySelector(`[data-action="${action}"][data-value="${CSS.escape(id)}"]`);
  next?.focus({preventScroll: true});
}

function exitSelection() {
  const [selected] = state.selected;
  const restoreFocus = relayAndroidLayout && state.selecting && sidebar.contains(document.activeElement);
  state.selecting = false;
  state.selected.clear();
  render({scrollToEnd: false});
  if (restoreFocus) {
    const row = sidebar.querySelector(`[data-action="chat"][data-value="${CSS.escape(selected)}"]`);
    (row || sidebar.querySelector('#search'))?.focus({preventScroll: true});
  }
}

function targetChats(value) {
  return value ? [value] : [...state.selected];
}

function finishAction(message) {
  if (dialog.open) dialog.close();
  state.selected.clear();
  state.selecting = false;
  saveDemo();
  render({scrollToEnd: false});
  announce(message);
}

function toggleChatProperty(property, ids, enabledLabel, disabledLabel) {
  const enabled = !ids.every(id => state.chats[id][property]);
  for (const id of ids) state.chats[id][property] = enabled;
  if (property === 'archived' && ids.includes(state.chat)) {
    unlockedChat = null;
    relayOpenedRoom = null;
    state.chat = null;
    state.mobileDetail = false;
  }
  finishAction(enabled ? enabledLabel : disabledLabel);
}

function chatActionItems(ids, selection = false) {
  const id = ids.length === 1 ? ids[0] : '';
  const value = selection ? '' : id;
  const everyone = field => ids.every(target => state.chats[target][field]);
  const actions = [];
  if (!selection) {
    actions.push(menuItem(everyone('pinned') ? 'Unpin' : 'Pin', 'pin', value, 'pin'));
    actions.push(menuItem(everyone('muted') ? 'Unmute' : 'Mute', 'mute', value, 'mute'));
    actions.push(menuItem(everyone('archived') ? 'Unarchive' : 'Archive', 'archive', value, 'archive'));
  }
  if (id) {
    actions.push(menuItem(state.shortcuts.includes(id) ? 'Remove chat shortcut' : 'Add chat shortcut', 'shortcut', id, 'next'));
    actions.push(menuItem(people[id].group ? 'View group' : 'View contact', 'contact', id, 'person'));
  }
  actions.push(menuItem(everyone('unread') ? 'Mark as read' : 'Mark as unread', 'mark-unread', value, 'chats'));
  if (selection) actions.push(menuItem('Select all', 'select-all', '', 'check'));
  if (id) actions.push(menuItem(state.chats[id].lock ? 'Remove chat lock' : 'Lock chat', 'chat-lock', id, 'lock'));
  actions.push(menuItem(everyone('favorite') ? 'Remove from Favourites' : 'Add to Favourites', 'favorite', value, 'star'));
  actions.push(menuItem('Add to list', 'chat-lists', value, 'plus'));
  actions.push(menuItem('Clear chat', 'clear-chat', value, 'trash'));
  if (ids.some(target => !people[target].group)) actions.push(menuItem(ids.filter(target => !people[target].group).every(target => state.blocked.includes(target)) ? 'Unblock' : 'Block', 'block', value, 'ban'));
  if (!selection && !state.chats[id].liveTopic) actions.push(menuItem('Delete', 'delete-chat', value, 'trash'));
  return actions.join('');
}

function chatActionMenu(ids, selection = false) {
  showDialog(selection ? 'More chat actions' : people[ids[0]].name, chatActionItems(ids, selection));
}

function androidChatActions(id) {
  return `<div class="android-chat-action-anchor">
    <button class="icon-button plain" type="button" data-action="chat-menu" data-value="${id}"
      aria-label="Conversation actions" aria-controls="android-chat-actions" aria-expanded="false">${icon('overflow')}</button>
    <div class="android-chat-actions" id="android-chat-actions" role="group" aria-label="Conversation actions" hidden>
      ${chatActionItems([id])}
    </div>
  </div>`;
}

function closeAndroidChatActions(restoreFocus = false) {
  const menu = document.querySelector('.android-chat-action-anchor > .android-chat-actions:not([hidden])');
  if (!menu) return false;
  const trigger = menu.previousElementSibling;
  menu.hidden = true;
  trigger.setAttribute('aria-expanded', 'false');
  if (restoreFocus) trigger.focus({preventScroll: true});
  return true;
}

function openAndroidChatActions(menu) {
  if (!menu) return;
  menu.hidden = false;
  menu.previousElementSibling.setAttribute('aria-expanded', 'true');
  menu.querySelector('.menu-item').focus({preventScroll: true});
}

function showChatPressActions(id) {
  if (!state.chats[id]) return;
  if (!state.selected.has(id)) chooseChat(id);
  openAndroidChatActions(sidebar.querySelector('#android-selection-actions'));
}

function closeMainMenu(restoreFocus = false) {
  if (!mainMenu.open) return false;
  mainMenu.open = false;
  if (restoreFocus) mainMenu.querySelector('summary').focus({preventScroll: true});
  return true;
}

function contactPicker(title, action) {
  if (relayPhoneRegistration && action === 'pick-chat') return relayPhoneChatForm(false);
  const contacts = Object.keys(people).filter(id => action !== 'dial' || (!people[id].group && (!relayPhoneRegistration || state.chats[id]?.liveTopic && !state.blocked.includes(id) && !chatIsLocked(id))));
  if (!contacts.length) return showDialog(title, '<p>Start a direct chat first to call a contact.</p>');
  showDialog(title, contacts.map(id => row({visual: avatar(id), title: people[id].name, subtitle: people[id].group ? 'Group chat' : 'Contact', action, value: id})).join(''));
}

function newGroup(withContact) {
  if (relayPhoneRegistration) return relayPhoneChatForm(true);
  if (relayConnectedAuth) return relayShowLiveChatForm(true);
  const contacts = Object.keys(people).filter(id => !people[id].group);
  showDialog('New group', `<form id="group-form" class="dialog-body">
    <label class="field-label">Group name<input class="text-field" name="name" required maxlength="40"></label>
    <fieldset class="group-members"><legend>Members</legend>${contacts.map(id => `<label><input type="checkbox" name="members" value="${id}" ${id === withContact ? 'checked' : ''}>${escapeHtml(people[id].name)}</label>`).join('')}</fieldset>
    <p class="form-feedback" role="status"></p><button class="primary-button" type="submit">Create group</button>
  </form>`);
}

function starredMessages() {
  const messages = Object.entries(state.chats).flatMap(([id, chat]) =>
    chatIsLocked(id) ? [] : chat.messages.flatMap((message, index) => message.starred ? row({
      visual: avatar(id), title: people[id].name, subtitle: `<span>${escapeHtml(message.text)}</span>`,
      action: 'profile-show-message', value: `${id}:${index}`
    }) : []));
  showDialog('Starred messages', messages.join('') || '<p>Star a message in a conversation to find it here.</p>');
}

function startCall(id, video) {
  if (relayPhoneRegistration) return startDirectCall(id, video);
  showDialog(video ? 'Video call' : 'Voice call', `<div class="dial-card">${avatar(id)}<strong>${escapeHtml(people[id].name)}</strong><p>Start a simulated call and add it to your history.</p>
    <button type="button" class="primary-button" data-action="${video ? 'connect-video' : 'connect-call'}" data-value="${id}">${icon(video ? 'video' : 'calls')}Start demo call</button></div>`);
}

function timeNow() {
  return new Intl.DateTimeFormat('en', {hour: 'numeric', minute: '2-digit'}).format(new Date());
}

function appendChatMessage(id, text, extra = {}, {durable = false, unread = false} = {}) {
  return appendChatMessages(id, [{text, ...extra}], {durable, unread});
}

function appendChatMessages(id, messages, {durable = false, unread = false} = {}) {
  if (!messages.length || messages.some(message => !message.text) || !people[id] || state.blocked.includes(id)) return false;
  const chat = state.chats[id] ||= {messages: []};
  const now = Date.now();
  const expiration = relayUsesSharedTimer(chat) ? 0 : relayDisappearingOptions[chat.disappearing];
  const previous = {time: chat.time, updated: chat.updated, unread: chat.unread, hiddenLocally: chat.hiddenLocally};
  delete chat.hiddenLocally;
  chat.time = timeNow();
  chat.updated = now;
  if (unread) chat.unread = (chat.unread || 0) + messages.length;
  for (const message of messages) chat.messages.push({createdAt: now, time: chat.time, sent: true, ...message,
    ...(expiration ? {expiresAt: now + expiration} : {})});
  if (saveDemo(durable)) return true;
  chat.messages.length -= messages.length;
  Object.assign(chat, previous);
  return false;
}

function sendMessage(field) {
  if (state.chats[state.chat]?.liveTopic) return relaySendLiveText(field);
  if (!appendChatMessage(state.chat, field.value.trim())) return;
  stageSentMessage(state.chat, field.form);
  field.value = '';
  render();
  document.querySelector('#message')?.focus();
}

function showContact(id) {
  const person = people[id];
  if (!person) return;
  if (state.chats[id]?.liveTopic) {
    const details = person.group ? (state.chats[id].liveMembers.length + 1) + ' members' : person.phone || 'Private chat';
    showDialog(person.group ? 'Group info' : 'Contact info', `<div class="dial-card">${avatar(id)}
      <strong>${escapeHtml(person.name)}</strong><p>${escapeHtml(details)}</p>
      ${person.group ? '' : menuItem(state.chats[id].business ? 'Remove business label' : 'Mark as business', 'business-label', id, 'edit')}
      ${menuItem('Open conversation', 'pick-chat', id, 'chats')}</div>`);
    return;
  }
  if (chatIsLocked(id)) return promptChatLock(id, 'open');
  if (!person.group && (!isPhoneLayout() || relayAndroidLayout)) return relayShowContactProfile(id);
  const members = person.members?.map(member => people[member].name).join(', ');
  showDialog(person.group ? 'Group info' : 'Contact info', `<div class="dial-card">${avatar(id)}
    <strong>${escapeHtml(person.name)}</strong><p>${escapeHtml(members || (person.group ? 'वार्तालाप group' : 'वार्तालाप contact'))}</p>
    ${menuItem('Open conversation', 'pick-chat', id, 'chats')}</div>`);
}

function showShortcuts() {
  showDialog('Chat shortcuts', state.shortcuts.map(id => row({
    visual: avatar(id), title: people[id].name, subtitle: '<span>Open conversation</span>', action: 'pick-chat', value: id
  })).join('') || '<p>Add a shortcut from a chat’s actions for quick access here.</p>');
}

function confirmAction(title, text, action, value) {
  showDialog(title, `<p>${text}</p><div class="dialog-actions">
    <button class="text-button" type="button" data-action="close-dialog">Cancel</button>
    <button class="primary-button danger" type="button" data-action="${action}" data-value="${value}">${title}</button></div>`);
  dialog.querySelector('[data-action="close-dialog"]').focus();
}

async function setBlocked(ids, blocked) {
  const contacts = ids.filter(id => !people[id].group);
  if (relayPhoneRegistration) {
    const session = relaySession;
    const connection = relayLiveConnection;
    if (!relayIsLiveConnection(connection) || connection.changingBlock) return;
    connection.changingBlock = true;
    connection.blockRevision = (connection.blockRevision || 0) + 1;
    let failed = false;
    try {
      for (const id of contacts) {
        try {
          const response = await relayPhoneRequest(blocked ? 'block' : 'unblock', {room: id.slice(5)});
          if (relaySession !== session) return;
          if (response.blocked !== blocked) throw Error();
          state.blocked = blocked ? [...new Set([...state.blocked, id])] : state.blocked.filter(key => key !== id);
          if (blocked) {
            relayClearPendingAttachments(id);
            clearPeerProfilePhoto(id);
          }
          saveDemo(true);
        } catch { failed = true; }
      }
    } finally {
      connection.changingBlock = false;
    }
    if (relaySession !== session) return;
    finishAction(failed ? 'Some changes could not be saved. Try again when connected.' : blocked ? 'Contact blocked' : 'Contact unblocked');
    return;
  }
  state.blocked = blocked
    ? [...new Set([...state.blocked, ...contacts])]
    : state.blocked.filter(id => !contacts.includes(id));
  finishAction(blocked ? 'Contact blocked' : 'Contact unblocked');
}

function connectCall(id, video) {
  state.calls.unshift({person: id, kind: 'outgoing', time: `Today, ${timeNow()}`, video});
  state.call = 0;
  saveDemo();
  showDialog(video ? 'Demo video call' : 'Demo voice call', `<div class="dial-card">${avatar(id)}<strong>${escapeHtml(people[id].name)}</strong>
    <p>Simulated call in progress</p><button type="button" class="primary-button danger" data-action="end-call">End call</button></div>`);
}

const actions = {
  chat: id => {
    if (state.selecting) return chooseChat(id);
    if (state.chats[id]?.archived && state.filter !== 'archived') return actions['pick-chat'](id);
    openChat(id);
  },
  'select-chat': chooseChat,
  'exit-selection': exitSelection,
  'selection-menu': () => {
    if (!closeAndroidChatActions(true)) openAndroidChatActions(sidebar.querySelector('#android-selection-actions'));
  },
  'chat-menu': id => {
    if (isPhoneLayout() || state.chats[id]?.liveTopic) {
      if (!closeAndroidChatActions(true)) openAndroidChatActions(detail.querySelector('#android-chat-actions'));
    }
    else if (isPhoneLayout() || relayConnectedAuth || relayPhoneRegistration) chatActionMenu([id]);
    else showDesktopConversationMenu(id);
  },
  filter: filter => {
    state.filter = filter;
    exitSelection();
    sidebar.querySelector('.list').scrollTop = 0;
    const activeFilter = sidebar.querySelector(`[data-action="filter"][data-value="${filter}"]`);
    activeFilter?.focus({preventScroll:true});
    activeFilter?.scrollIntoView({block:'nearest',inline:'nearest'});
  },
  back: () => {
    if (dismissMessageSelection()) return;
    const leavingChat = state.tab === 'chats' && state.mobileDetail;
    relayStopTyping();
    unlockedChat = null;
    state.mobileDetail = false;
    render({scrollToEnd: false});
    if (leavingChat) slidePhonePane(sidebar, -1);
    sidebar.querySelector('.is-selected, h1')?.focus({preventScroll: true});
  },
  compose: () => relayConnectedAuth ? relayShowLiveChatForm(false) : contactPicker('New chat', 'pick-chat'),
  'chat-by-number': number => {
    const account = relayActiveAccount();
    if (!relayPhoneRegistration || !account || number === account.number || relayNormalizeNumber(number) !== number) return;
    const existing = relayPhonePerson(number, Object.keys(state.chats)) || relayPhonePerson(number);
    if (existing) return actions['pick-chat'](existing);
    return relayOpenPhoneRoom([number]);
  },
  'pick-chat': id => {
    if (dialog.open) dialog.close();
    state.selected.clear();
    state.selecting = false;
    state.search = '';
    state.filter = state.chats[id]?.archived ? 'archived' : 'all';
    openChat(id);
  },
  'chat-lock': id => promptChatLock(id, state.chats[id].lock ? 'remove' : 'set'),
  'chat-lists': id => showConversationLists(targetChats(id)),
  'header-camera': () => document.querySelector('#header-photo').click(),
  'new-group': newGroup,
  starred: starredMessages,
  shortcuts: showShortcuts,
  'menu-setting': id => {
    dialog.close();
    if (id) openSetting(id);
    else openTab('settings');
  },
  'close-dialog': () => dialog.close(),
  pin: id => toggleChatProperty('pinned', targetChats(id), 'Chat pinned', 'Chat unpinned'),
  mute: id => toggleChatProperty('muted', targetChats(id), 'Chat muted', 'Chat unmuted'),
  archive: id => toggleChatProperty('archived', targetChats(id), 'Chat archived', 'Chat restored'),
  favorite: id => toggleChatProperty('favorite', targetChats(id), 'Added to favorites', 'Removed from favorites'),
  'delete-chat': id => {
    if (targetChats(id).some(key => state.chats[key].lock)) return announce('Remove the chat lock before deleting.');
    confirmAction('Delete chat', 'Remove the selected chats and their messages from this device?', 'confirm-delete', id);
  },
  'confirm-delete': value => {
    const ids = targetChats(value);
    const removed = ids.flatMap(id => state.chats[id]?.messages || []);
    for (const id of ids) {
      const chat = state.chats[id];
      // Sync returns all memberships. Keep the route so a deleted chat stays
      // hidden until the person reopens it or receives a new message.
      if (!chat?.liveTopic) delete state.chats[id];
      else state.chats[id] = {liveTopic:chat.liveTopic, liveMembers:chat.liveMembers,
        messages:[], hiddenLocally:true, updated:chat.updated};
    }
    state.shortcuts = state.shortcuts.filter(id => !ids.includes(id));
    for (const list of state.chatLists) list.chats = list.chats.filter(id => !ids.includes(id));
    if (ids.includes(state.chat)) {
      state.chat = null;
      state.mobileDetail = false;
    }
    finishAction('Chat deleted');
    relayDeleteMessageAttachments(removed);
  },
  'clear-chat': id => {
    if (targetChats(id).some(chatIsLocked)) return announce('Unlock the chat before clearing messages.');
    confirmAction('Clear chat', 'Remove all messages from the selected chats on this device?', 'confirm-clear', id);
  },
  'confirm-clear': id => {
    const ids = targetChats(id);
    const removed = ids.flatMap(id => state.chats[id]?.messages || []);
    ids.forEach(id => {
      if (state.chats[id]) Object.assign(state.chats[id], {messages: [], unread: 0, time: ''});
    });
    finishAction('Chat cleared');
    relayDeleteMessageAttachments(removed);
  },
  'mark-unread': value => {
    const ids = targetChats(value);
    const unread = ids.every(id => state.chats[id].unread) ? 0 : 1;
    ids.forEach(id => { state.chats[id].unread = unread; });
    finishAction(unread ? 'Marked unread' : 'Marked read');
  },
  'select-all': () => {
    dialog.close();
    const ids = visibleChats().map(([id]) => id);
    if (!ids.length) return;
    state.selected = new Set(ids);
    render({scrollToEnd: false});
    sidebar.querySelector('[data-action="selection-menu"]').focus();
  },
  shortcut: id => {
    const exists = state.shortcuts.includes(id);
    state.shortcuts = exists ? state.shortcuts.filter(other => other !== id) : [...state.shortcuts, id];
    finishAction(exists ? 'Shortcut removed' : 'Shortcut added');
  },
  contact: showContact,
  block: value => {
    const contacts = targetChats(value).filter(id => !people[id].group);
    if (contacts.every(id => state.blocked.includes(id))) setBlocked(contacts, false);
    else confirmAction('Block contact', 'This device will stop sending and receiving messages in the selected direct chats until you unblock them.', 'confirm-block', value);
  },
  'confirm-block': value => setBlocked(targetChats(value), true),
  unblock: id => setBlocked([id], false),
  'star-message': index => {
    const message = state.chats[state.chat]?.messages[index];
    if (!message) return;
    message.starred = !message.starred;
    saveDemo();
    renderDetail(false);
    detail.querySelector(`[data-action="star-message"][data-value="${index}"]`)?.focus({preventScroll: true});
  },
  attach: () => document.querySelector('#attachment').click(),
  'add-story': () => showDialog('Add story', `<form id="story-form" class="dialog-body">
    <label class="field-label">Status update<textarea class="text-field" name="text" maxlength="160" rows="3" placeholder="What’s new?" required></textarea></label>
    ${relayPhoneRegistration ? updateAudience() : ''}
    <button class="primary-button" type="submit" ${relayPhoneRegistration && !shareTargets(null,true).length ? 'disabled' : ''}>Post story</button></form>`),
  story: openStory,
  'relative-story': delta => {
    const current = state.stories.find(story => story.id === state.story);
    if (!current) return;
    const sequence = storySequence(current);
    const next = sequence[sequence.indexOf(current) + Number(delta)];
    if (next) openStory(next.id);
  },
  'delete-story': () => {
    state.stories = state.stories.filter(story => story.id !== state.story);
    state.story = null;
    state.mobileDetail = false;
    saveDemo();
    render();
    announce(relayPhoneRegistration ? 'Removed from this device' : 'Story deleted');
  },
  'call-details': index => {
    state.call = Number(index);
    state.mobileDetail = true;
    render();
  },
  'new-call': () => contactPicker('New call', 'dial'),
  'business-label': id => {
    if (!state.chats[id] || people[id].group) return;
    state.chats[id].business = !state.chats[id].business;
    finishAction(state.chats[id].business ? 'Business label added' : 'Business label removed');
  },
  dial: id => startCall(id, false),
  'start-call': id => startCall(id, false),
  'start-video': id => startCall(id, true),
  'connect-call': id => connectCall(id, false),
  'connect-video': id => connectCall(id, true),
  'end-call': () => {
    dialog.close();
    render();
    announce('Demo call ended');
  },
  setting: openSetting,
  'settings-disappearing': () => settingsChatChooser('Disappearing messages', 'profile-disappearing'),
  'settings-history': () => settingsChatChooser('Export a chat', 'profile-export'),
  'settings-invite': async () => {
    const url = 'https://lifeandtales.github.io/vartalap-demo/';
    const showLink = () => showDialog('Invite a friend', `<a href="${url}" rel="noopener noreferrer" target="_blank">Open Vartalap desktop</a>`);
    try {
      if (navigator.share) await navigator.share({title:'वार्तालाप', url});
      else if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(url); announce('App link copied'); }
      else showLink();
    } catch (error) {
      if (error.name !== 'AbortError') showLink();
    }
  },
  'desktop-settings-index': () => {
    state.setting = null;
    renderDetail();
    detail.querySelector('[data-action="setting"]')?.focus({preventScroll: true});
  },
  'desktop-settings-close': () => {
    openTab('chats');
    mainMenu.querySelector('summary').focus({preventScroll: true});
  }
};

document.addEventListener('click', event => {
  if (event.detail && isLongPressRelease()) {
    event.preventDefault();
    suppressChatClickUntil = 0;
    sidebar.querySelector('#android-selection-actions:not([hidden]) .menu-item')?.focus({preventScroll: true});
    return;
  }
  const control = event.target.closest('[data-action]');
  if (!event.target.closest('.android-chat-action-anchor')) closeAndroidChatActions();
  if (!mainMenu.contains(event.target)) closeMainMenu();
  const tab = event.target.closest('.nav-button[data-tab]');
  if (tab) {
    openTab(tab.dataset.tab);
    navigation.querySelector(`[data-tab="${tab.dataset.tab}"]`)?.focus({preventScroll: true});
    return;
  }
  if (!control) return;
  if (mainMenu.contains(control)) closeMainMenu(true);
  if (control.closest('#android-selection-actions')) closeAndroidChatActions(true);
  const fromAndroidMenu = control.closest('#android-chat-actions') && closeAndroidChatActions(true);
  actions[control.dataset.action]?.(control.dataset.value);
  if (fromAndroidMenu && !dialog.open && document.activeElement === document.body) {
    detail.querySelector('.android-chat-action-anchor > button')?.focus({preventScroll: true});
  }
});

document.addEventListener('focusin', event => {
  if (!event.target.closest('.android-chat-action-anchor') && !isLongPressRelease()) closeAndroidChatActions();
  if (!mainMenu.contains(event.target)) closeMainMenu();
});

const formActions = {
  'message-form': form => sendMessage(form.querySelector('textarea')),
  'profile-form': form => {
    if (form.elements.username) return relayUpdatePhoneUsername(form, true);
    relaySaveProfileForm(form);
  },
  'group-form': groupForm => {
    const data = new FormData(groupForm);
    const name = data.get('name').trim();
    const members = data.getAll('members');
    if (!name || !members.length) {
      groupForm.querySelector('.form-feedback').textContent = 'Enter a group name and choose at least one member.';
      return;
    }
    const id = `group-${Date.now()}`;
    const group = {name, members, group: true, color: '#e1e9ff'};
    people[id] = group;
    state.groups[id] = group;
    state.chats[id] = {messages: [], updated: Date.now()};
    actions['pick-chat'](id);
    announce('Group created');
  },
  'story-form': storyForm => {
    const text = new FormData(storyForm).get('text').trim();
    if (!text) return;
    if (relayPhoneRegistration) return postPrivateUpdate(storyForm, text);
    const postedAt = Date.now();
    const id = `story-${postedAt}`;
    state.stories.unshift({id, person: 'you', scene: 'text', text, time: 'Just now', postedAt, viewed: true});
    dialog.close();
    openStory(id);
    announce('Story posted');
  }
};

document.addEventListener('submit', event => {
  const submit = formActions[event.target.id];
  if (!submit) return;
  event.preventDefault();
  submit(event.target);
});

document.addEventListener('input', event => {
  if (event.target.dataset.profileField && !event.isComposing) relayShowProfileFieldState(event.target);
  if (event.target.id === 'search-settings') {
    const term = event.target.value.trim().toLowerCase();
    let count = 0;
    for (const section of detail.querySelectorAll('.settings-section')) {
      for (const entry of section.querySelectorAll('.list-row')) {
        entry.hidden = !entry.textContent.toLowerCase().includes(term);
        if (!entry.hidden) count++;
      }
      section.hidden = !section.querySelector('.list-row:not([hidden])');
    }
    detail.querySelector('.settings-no-results').hidden = count > 0;
  }
  if (event.target.id === 'search') {
    state.search = event.target.value;
    sidebar.querySelector('#chat-list').innerHTML = chatRows();
  }
  if (event.target.id === 'message') {
    event.target.style.height = 'auto';
    event.target.style.height = `${event.target.scrollHeight + 2}px`;
  }
});

document.addEventListener('compositionend', event => {
  if (event.target.dataset.profileField) relayShowProfileFieldState(event.target);
});

document.addEventListener('change', event => {
  const input = event.target;
  if (input.dataset.preference) {
    state.preferences[input.dataset.preference] = input.checked;
    document.body.classList.toggle('reduce-motion', Boolean(state.preferences['Reduce motion']));
    saveDemo();
    if (syncedPreferenceKeys.includes(input.dataset.preference)) relayQueueAccountSetting(input.dataset.preference,input.checked);
    if (input.dataset.preference === 'Show online status' && relayPhoneRegistration) {
      if (!input.checked) relayStopTyping();
      relayRefreshPhonePresence(relayLiveConnection, true);
      relayRenderPhonePresence();
    }
  } else if (input.id === 'relay-new-device-check') {
    relayToggleDeviceCheck(input);
  } else if (input.name === 'settings-color' && Object.hasOwn(relayChatThemes, input.value)) {
    state.preferences['Chat color'] = input.value;
    saveDemo();
    relayQueueAccountSetting('Chat color',input.value);
  } else if (input.id === 'attachment' && input.files[0]) {
    const file = input.files[0];
    input.value = '';
    relaySendSelectedFiles(relayComposerTarget(), [file], 'file');
  }
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && (closeAndroidChatActions(true) || closeMainMenu(true))) {
    event.preventDefault();
    return;
  }
  if ((event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10'))) {
    const chat = event.target.closest('[data-action="chat"]');
    if (chat) {
      event.preventDefault();
      showChatPressActions(chat.dataset.value);
      return;
    }
  }
  if (event.key === 'Escape' && state.selecting && !dialog.open && !event.defaultPrevented) exitSelection();
  if (event.target.id === 'search' && event.key === 'Enter' && !state.selecting && !event.isComposing) {
    const number = relaySearchPhoneNumber(state.search);
    if (number) {
      event.preventDefault();
      actions['chat-by-number'](number);
    }
  }
  if (event.target.id !== 'message' || event.key !== 'Enter' || event.shiftKey ||
      event.isComposing || event.keyCode === 229 || !state.preferences['Enter to send']) return;
  event.preventDefault();
  event.target.form.requestSubmit();
});

let press;
let suppressChatClickUntil = 0;

function isLongPressRelease() {
  // Touch release can click a different row after the selection toolbar moves the list.
  return press?.triggered || performance.now() < suppressChatClickUntil;
}

function cancelPress() {
  if (!press) return;
  clearTimeout(press.timer);
  if (press.triggered) suppressChatClickUntil = performance.now() + 350;
  press = null;
}

function triggerPress() {
  clearTimeout(press.timer);
  press.triggered = true;
  showChatPressActions(press.chatId);
}

window.addEventListener('pointerdown', () => { suppressChatClickUntil = 0; }, true);

sidebar.addEventListener('pointerdown', event => {
  const chat = event.target.closest('[data-action="chat"]');
  if (!chat || !event.isPrimary || event.button !== 0 || (state.selecting && !relayAndroidLayout)) return;
  cancelPress();
  press = {id: event.pointerId, chatId: chat.dataset.value, x: event.clientX, y: event.clientY, triggered: false};
  press.timer = setTimeout(() => {
    if (chat.isConnected) triggerPress();
  }, 500);
});

window.addEventListener('pointermove', event => {
  if (press?.id === event.pointerId && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 10) cancelPress();
});

for (const type of ['pointerup', 'pointercancel']) {
  window.addEventListener(type, event => {
    if (press?.id === event.pointerId) cancelPress();
  });
}

sidebar.addEventListener('contextmenu', event => {
  const chat = event.target.closest('[data-action="chat"]');
  if (!chat) return;
  event.preventDefault();
  if (press?.chatId === chat.dataset.value) triggerPress();
  else showChatPressActions(chat.dataset.value);
});

dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (!dialog.dataset.profilePhotoSaving &&
      (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) dialog.close();
});

document.querySelector('#logo').innerHTML = icon('logo');

if (relayAndroidApp) {
  window.relayAndroidBack = () => {
    if (closeReactionPicker(true)) return true;
    if (dialog.open) {
      if (!dialog.dataset.profilePhotoSaving) dialog.close();
    }
    else if (dismissMessageSelection() || closeAndroidChatActions(true) || closeMainMenu(true)) return true;
    else if (state.selecting) exitSelection();
    else if (state.tab === 'settings') state.setting ? actions['desktop-settings-index']() : actions['desktop-settings-close']();
    else if (state.mobileDetail) actions.back();
    else if (state.tab !== 'chats') openTab('chats');
    else return false;
    return true;
  };
}

// Local privacy screen. A successful PIN check is valid only while this chat is open.
let unlockedChat = null;
function chatIsLocked(id) {
  return relayChatExpiryPending(id) || Boolean(state.chats?.[id]?.lock && id !== unlockedChat);
}

function promptChatLock(id, mode) {
  if (relayChatExpiryPending(id)) {
    relaySyncLiveChats();
    return announce('Checking the disappearing chat timer.');
  }
  const chat = state.chats[id];
  if (!chat || !crypto.subtle) return announce('Chat lock needs a secure connection.');
  const setup = mode === 'set';
  const title = setup ? 'Lock chat' : mode === 'remove' ? 'Remove chat lock' : 'Unlock chat';
  const pinField = (label, name) => `<label class="field-label">${label}
    <input class="text-field" type="password" name="${name}" autocomplete="off" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" minlength="6" required></label>`;
  showDialog(title, `<form id="chat-pin" class="auth-form">
    <p>${setup ? 'Choose a six-digit PIN for this chat on this device. Keep it safe. There is no PIN recovery.' : 'Enter the six-digit PIN for this chat.'}</p>
    ${pinField('Chat PIN', 'pin')}${setup ? pinField('Confirm PIN', 'confirmPin') : ''}
    <p class="form-feedback" role="alert"></p><button type="submit" class="primary-button">${title}</button>
  </form>`);
  const form = dialog.querySelector('#chat-pin');
  form.elements.pin.focus();
  const account = relayActiveAccount()?.id;
  form.onsubmit = async event => {
    event.preventDefault();
    const submit = form.querySelector('button');
    if (submit.disabled) return;
    const feedback = form.querySelector('.form-feedback');
    const pin = form.elements.pin.value;
    if (setup && pin !== form.elements.confirmPin.value) {
      feedback.textContent = 'The PINs do not match.';
      return;
    }
    submit.disabled = true;
    const previous = chat.lock;
    try {
      const salt = setup ? relayId() : previous.salt;
      const encode = value => new TextEncoder().encode(value);
      const key = await crypto.subtle.importKey('raw', encode(pin), 'PBKDF2', false, ['deriveBits']);
      const bytes = await crypto.subtle.deriveBits({name:'PBKDF2', salt:encode(salt), iterations:600000, hash:'SHA-256'}, key, 256);
      const digest = btoa(String.fromCharCode(...new Uint8Array(bytes)));
      if (!dialog.open || !form.isConnected || document.hidden || account !== relayActiveAccount()?.id) return;
      if (chat !== state.chats[id] || previous !== chat.lock) {
        feedback.textContent = 'The chat changed. Close this window and try again.';
        return;
      }
      if (!setup && digest !== previous.digest) {
        form.reset();
        feedback.textContent = 'Incorrect PIN. Try again.';
        form.elements.pin.focus();
        return;
      }
      if (mode === 'open') {
        unlockedChat = id;
        return actions['pick-chat'](id);
      }
      if (setup) chat.lock = {salt, digest};
      else delete chat.lock;
      if (!saveDemo(true)) {
        chat.lock = previous;
        feedback.textContent = 'Could not save the lock. Check device storage.';
        return;
      }
      if (state.chat === id) {
        unlockedChat = null;
        if (setup) { state.chat = null; state.mobileDetail = false; }
      }
      finishAction(setup ? 'Chat locked on this device' : 'Chat lock removed');
    } catch {
      feedback.textContent = 'Could not check the PIN. Try again.';
    } finally {
      submit.disabled = false;
    }
  };
}

function hideLockedChat() {
  if (dialog.querySelector('#chat-pin') && dialog.open) dialog.close();
  if (!unlockedChat) return;
  unlockedChat = null;
  if (dialog.open) dialog.close();
  state.chat = null;
  state.mobileDetail = false;
  if (!workspace.hidden) render();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) hideLockedChat(); });
window.addEventListener('pagehide', hideLockedChat);
dialog.addEventListener('close', () => {
  if (!dialog.open) dialog.querySelector('#chat-pin')?.reset();
});

document.querySelector('#header-photo').addEventListener('change', event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  const url = URL.createObjectURL(file);
  showDialog('Photo preview', `<img class="camera-preview" alt="Selected photo" src="${url}">
    <button type="button" class="primary-button" id="share-camera-photo">Send to a chat</button>
    <button type="button" class="primary-button" data-action="close-dialog">Done</button>`);
  dialog.querySelector('#share-camera-photo').onclick = () => chooseShareTarget({photo:file,text:file.name || 'Photo'}, null);
  dialog.addEventListener('close', () => {
    URL.revokeObjectURL(url);
    relayNativeMediaCommand('release-capture');
  }, {once: true});
});
