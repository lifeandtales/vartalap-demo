'use strict';

const paths = {
  logo: '<path d="M4 7h11l-3-3m3 3-3 3M20 17H9l3 3m-3-3 3-3"/>',
  chats: '<path d="M20 16a3 3 0 0 1-3 3H9l-5 3V7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3z"/><path d="M8 9h8m-8 5h5"/>',
  stories: '<circle cx="12" cy="12" r="4"/><path d="M12 2a10 10 0 0 1 8.7 5m.9 5a10 10 0 0 1-5.4 8.9M11 22A10 10 0 0 1 2 12m1.8-5.7A10 10 0 0 1 7 3.3"/>',
  storyCards: '<path d="M7 5V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-1"/><rect x="3" y="6" width="14" height="15" rx="2"/><circle cx="8" cy="11" r="1.25"/><path d="m4 18 4-3 2 2 3-4 3 4"/>',
  calls: '<path d="M7.3 3H4.6A1.6 1.6 0 0 0 3 4.7c.6 9 7.3 15.7 16.3 16.3a1.6 1.6 0 0 0 1.7-1.6v-2.7a1.6 1.6 0 0 0-1.2-1.5l-3.2-.8a1.6 1.6 0 0 0-1.5.4l-1.4 1.4a13.5 13.5 0 0 1-5.9-5.9l1.4-1.4a1.6 1.6 0 0 0 .4-1.5l-.8-3.2A1.6 1.6 0 0 0 7.3 3z"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m9 3-.6 2.5-1.5.9-2.5-.7-2 3.5 1.9 1.8v1.9l-1.9 1.8 2 3.5 2.5-.7 1.5.9.6 2.6h4l.7-2.6 1.5-.9 2.5.7 2-3.5-1.9-1.8v-1.9l1.9-1.8-2-3.5-2.5.7-1.5-.9L13 3z" transform="translate(1 0)"/>',
  edit: '<path d="m13 6 5 5M4 20l4.5-1 11-11a2.8 2.8 0 0 0-4-4l-11 11z"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  back: '<path d="m15 5-7 7 7 7"/>',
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
  profile: {title: 'Profile', icon: 'person', summary: 'Name and about'},
  account: {title: 'Account', icon: 'key', summary: 'Phone number and sign-in options'},
  privacy: {title: 'Privacy', icon: 'lock', summary: 'Visibility, read receipts and blocked contacts', fields: [
    ['Show online status', 'Let your contacts see when you’re online'],
    ['Read receipts', 'Share when you’ve read a message']
  ]},
  chats: {title: 'Chats', icon: 'chats', summary: 'Appearance and chat history', fields: [
    ['Enter to send', 'Send messages with Enter on a physical keyboard'],
    ['Show message wallpaper', 'Display the dotted background in conversations']
  ]},
  notifications: {title: 'Notifications', icon: 'bell', summary: 'Message and call alerts', fields: [
    ['Message alerts', 'Show alerts for new messages'],
    ['Call alerts', 'Show alerts for incoming calls'],
    ['Show previews', 'Include message text in alerts']
  ]},
  storage: {title: 'Storage and data', icon: 'storage', summary: 'Local media and data preferences', fields: [
    ['Reduced call data', 'Prefer lower data use for calls'],
    ['Auto-download media', 'Download media automatically']
  ]},
  accessibility: {title: 'Accessibility', icon: 'access', summary: 'Text size and motion', fields: [
    ['Larger message text', 'Increase the size of text in conversations'],
    ['Reduce motion', 'Avoid animated transitions']
  ]},
  language: {title: 'App language', icon: 'globe', summary: 'Preferred language'},
  devices: {title: 'Linked devices', icon: 'devices', summary: 'Manage other sessions'},
  help: {title: 'Help', icon: 'help', summary: 'Using वार्तालाप and about this preview'}
};

const tabs = [['chats', 'Chats'], ['stories', 'Stories'], ['calls', 'Calls'], ['settings', 'Settings']];
const sidebar = document.querySelector('#sidebar-content');
const navigation = document.querySelector('#navigation');
const androidSections = document.querySelector('.android-sections');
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
if (relayAndroidLayout) {
  androidSections.hidden = false;
  androidSections.querySelector('.android-sections-panel').prepend(navigation);
  androidSections.querySelector('.android-section-tools').innerHTML = mainMenuItems();
}
syncLayout();
let toastTimer;

const state = {};
const demoPreferences = {
  'Enter to send': true, 'Show message wallpaper': true, 'Show online status': true,
  'Read receipts': true, 'Message alerts': true, 'Call alerts': true
};

function restoreDemo(saved = {}, resetNavigation = true) {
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
    language: saved.language || 'English'
  });
  Object.assign(people, relayPhoneRegistration ? {} : demoPeople, state.groups, state.connectedPeople);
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
  const {chats, stories, calls, groups, connectedPeople, phoneContacts, profile, preferences, shortcuts, blocked, chatLists, language} = state;
  return relayStorage.saveData(account.id, {chats, stories, calls, groups, connectedPeople, phoneContacts, profile, preferences, shortcuts, blocked, chatLists, language}, durable);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[char]);
}

function initials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
}

function avatar(id) {
  const person = id === 'you' ? state.profile : people[id];
  const visible = person.group ? icon('group') : person.phoneContact ? icon('person') : escapeHtml(initials(person.name));
  return `<span class="avatar ${person.photo ? 'has-photo' : ''}" data-person="${id}" style="--photo:${person.photo || 'center'};--avatar-color:${person.color || '#e8eaff'}" aria-hidden="true">${visible}</span>`;
}

function button(name, label, action, classes = '', value = '') {
  return `<button type="button" class="icon-button ${classes}" data-action="${action}" data-value="${value}" aria-label="${label}" title="${label}">${icon(name)}</button>`;
}

function row({visual, title, subtitle, end = '', action, value, selected = false, pressed}) {
  const chatShortcuts = relayAndroidLayout && action === 'chat' ? ' aria-keyshortcuts="Shift+F10 ContextMenu"' : '';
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
      if (state.filter === 'archived' ? !chat.archived : chat.archived) return false;
      if (state.filter === 'unread' && !chat.unread) return false;
      if (state.filter === 'favorites' && !chat.favorite) return false;
      if (list && !list.chats.includes(id)) return false;
      return !query || people[id].name.toLowerCase().includes(query) ||
        chat.messages.some(message => message.text.toLowerCase().includes(query));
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
    const preview = chat.messages.at(-1)?.text || 'No messages yet';
    const visual = `<span class="avatar-wrap">${avatar(id)}${chosen ? `<span class="selection-check">${icon('tick')}</span>` : ''}</span>`;
    const selectButton = relayAndroidLayout || state.selecting ? '' : button('more', 'Select chat', 'select-chat', 'plain row-more', id);
    return `<div class="chat-row${chosen ? ' chosen' : ''}">${row({visual, title, subtitle: `<span>${escapeHtml(preview)}</span>`, end, action: 'chat', value: id, selected: !state.selecting && state.chat === id, pressed: state.selecting ? chosen : undefined})}${selectButton}</div>`;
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
  return rows.join('') || '<p class="empty-list">No chats to show.</p>';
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
    ${button('close', 'Exit selection', 'exit-selection', 'plain')}
    <strong>${chats.length} selected</strong>
    ${relayAndroidLayout ? `<div class="android-selection-quick">${quickActions}</div>` : quickActions}
    ${relayAndroidLayout ? `<div class="android-chat-action-anchor">
      <button class="android-menu-trigger" type="button" data-action="selection-menu"
        aria-controls="android-selection-actions" aria-expanded="false">Actions</button>
      <div class="android-chat-actions android-selection-actions" id="android-selection-actions" role="group" aria-label="Chat actions" hidden>
        ${chatActionItems([...state.selected], true)}
      </div>
    </div>` : button('more', 'More chat actions', 'selection-menu', 'plain')}
  </div>`;
}

function desktopSettingsOpen() {
  return !isPhoneLayout() && state.tab === 'settings';
}

function storyPostingTime(story) {
  if (!relayAndroidLayout || !Number.isFinite(story.postedAt)) return story.time;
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
  return relayAndroidLayout
    ? state.stories.filter(item => item.person === story.person).reverse()
    : state.stories;
}

function renderSidebar() {
  sidebar.dataset.tab = desktopSettingsOpen() ? 'chats' : state.tab;
  if (sidebar.dataset.tab === 'chats') {
    const searchLabel = relayPhoneRegistration ? 'Search chats or phone number' : 'Search chats';
    const search = `<label class="search-box">${icon('search')}<input id="search" type="search" aria-label="${searchLabel}" placeholder="${searchLabel}" value="${escapeHtml(state.search)}"></label>`;
    const filters = [['all', 'All'], ['unread', 'Unread'], ['favorites', 'Favorites'], ['archived', 'Archived']];
    const filterButton = ([id, label]) => `<button type="button" class="filter" data-action="filter" data-value="${id}" aria-pressed="${state.filter === id}">${escapeHtml(label)}</button>`;
    const lists = !isPhoneLayout() && state.chatLists.length
      ? `<div class="filters chat-list-filters" aria-label="Custom chat lists">${state.chatLists.map(list => filterButton([list.id, list.name])).join('')}</div>`
      : '';
    const mainMenu = relayAndroidLayout ? '' : button('more', 'Main menu', 'menu', 'plain');
    const chatHeader = heading('Chats', button('edit', 'New chat', 'compose', 'primary') + mainMenu, search);
    const androidSelection = relayAndroidLayout && state.selecting;
    sidebar.innerHTML = `${state.selecting ? selectionToolbar() : chatHeader}
      ${androidSelection ? `<div class="android-selection-search">${search}</div>` :
        `<div class="filters" aria-label="Chat filters">${filters.map(filterButton).join('')}</div>${lists}`}
      <div class="list" id="chat-list">${chatRows()}</div>`;
  } else if (state.tab === 'stories') {
    const stories = relayAndroidLayout ? groupStoryRows(state.stories) :
      state.stories.map(story => ({story, latest: story, viewed: story.viewed, selected: state.story === story.id}));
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
    sidebar.innerHTML = `${heading('Stories', button('plus', 'Add story', 'add-story', 'primary'))}
      <div class="list${relayAndroidLayout ? ' story-list' : ''}">
        ${own.length ? storyRows(own) : row({visual: `<span class="status-icon">${icon('plus')}</span>`, title: 'Your story', subtitle: '<span>Share a status update</span>', action: 'add-story', value: ''})}
        ${section(recent, relayAndroidLayout ? 'Recent stories' : 'Recent updates')}
        ${section(viewed, relayAndroidLayout ? 'Viewed stories' : 'Viewed updates')}
        ${section(muted, relayAndroidLayout ? 'Muted stories' : 'Muted updates')}
      </div>`;
  } else if (state.tab === 'calls') {
    sidebar.innerHTML = `${heading('Calls', button('plus', 'New call', 'new-call', 'primary'))}<div class="list"><h2 class="list-label">Recent calls</h2>${state.calls.map((call, i) => row({
      visual: avatar(call.person), title: people[call.person].name,
      subtitle: `${icon(call.kind === 'outgoing' ? 'outgoing' : 'incoming')}<span class="${call.kind === 'missed' ? 'missed' : ''}">${escapeHtml(call.time)}${call.kind === 'missed' ? ' · Missed' : ''}</span>`,
      end: `<span class="chevron">${icon(call.video ? 'video' : 'calls')}</span>`, action: 'call-details', value: i, selected: state.call === i
    })).join('')}</div>`;
  } else {
    sidebar.innerHTML = `${heading('Settings')}<div class="list">${settingsRows()}</div>`;
  }
}

function settingsRows() {
  const username = relayActiveAccount()?.username;
  const subtitle = relayPhoneRegistration ? (username ? '@' + username : '') : state.profile.about;
  return `${row({visual: avatar('you'), title: state.profile.name, subtitle: `<span>${escapeHtml(subtitle)}</span>`, end: icon('next'), action: 'setting', value: 'profile', selected: state.setting === 'profile'})}
    <h2 class="list-label">Preferences</h2>
    ${Object.entries(settings).filter(([id]) => id !== 'profile' && !(relayPhoneRegistration && id === 'devices')).map(([id, item]) => row({
      visual: `<span class="setting-icon">${icon(item.icon)}</span>`, title: item.title, subtitle: `<span>${item.summary}</span>`,
      end: `<span class="chevron">${icon('next')}</span>`, action: 'setting', value: id, selected: state.setting === id
    })).join('')}`;
}

function header(title, subtitle = '', visual = '', actions = '', contactId = '') {
  const name = escapeHtml(title);
  const heading = `<div class="detail-heading"><h2>${name}</h2>${subtitle}</div>`;
  let identity = visual + heading;
  if (contactId) {
    const online = people[contactId].online;
    identity = `<h2 class="contact-trigger-heading">
      <button class="contact-trigger" type="button" data-action="contact" data-value="${contactId}" aria-haspopup="dialog"
        aria-label="View contact profile for ${name}">${visual}
        <span class="detail-heading"><strong class="contact-name">${name}</strong>
          <span class="contact-subtitle ${online ? 'online' : ''}">${online ? 'Online' : 'Contact'}</span>
        </span>
      </button></h2><div class="contact-static">${visual}${heading}</div>`;
  }
  return `<header class="detail-header">${button('back', 'Back', 'back', 'mobile-back plain')}${identity}<div class="detail-actions">${actions}</div></header>`;
}

function emptyPanel(name, title, description) {
  return `<div class="empty-panel"><div class="empty-inner"><span class="status-icon">${icon(name)}</span><h2>${title}</h2><p>${description}</p></div></div>`;
}

function messageMarkup(message, id, index) {
  const picture = message.scene ? `<span class="message-image scene scene-${message.scene}" role="img" aria-label="${escapeHtml(message.imageLabel || 'Sunrise over Cedar Ridge')}"></span>` : '';
  const attachment = message.file ? '<span class="file-label">Attachment</span>' : '';
  const shared = message.contactId && people[message.contactId] ? `<button class="shared-contact" type="button"
    data-action="contact" data-value="${message.contactId}" aria-haspopup="dialog">
    ${avatar(message.contactId)}<span><strong>${escapeHtml(people[message.contactId].name)}</strong><small>Shared contact</small></span>
  </button>` : '';
  return `<article class="message ${message.sent ? 'sent' : ''}" data-message="${index}" data-chat-id="${id}">
    ${picture}${attachment}${shared || (message.media ? relayComposerMessage(message) : `<p>${escapeHtml(message.text)}</p>`)}
    ${message.liveId && !message.sent && people[id].group ? `<span class="file-label">${escapeHtml(relayLiveSenderLabel(message))}</span>` : ''}
    <time>${message.starred ? icon('star') : ''}${escapeHtml(message.time)}${message.sent && !message.liveId ? icon('check') : ''}${relayLiveDeliveryLabel(message)}</time>
    <button type="button" class="message-star" data-action="star-message" data-value="${index}" aria-label="${message.starred ? 'Unstar message' : 'Star message'}" aria-pressed="${Boolean(message.starred)}">${icon('star')}</button>
  </article>`;
}

function conversation() {
  const id = state.chat;
  const chat = state.chats[id];
  if (!chat) return emptyPanel('chats', 'Your conversations', 'Choose a chat or start a new one.');
  const person = people[id];
  const subtitle = person.group ? 'Group chat' : person.online ? 'Online' : 'Contact';
  const title = header(person.name, `<p class="${person.online ? 'online' : ''}">${subtitle}</p>`, avatar(id),
    (person.group || chat.liveTopic ? '' : button('video', 'Video call', 'start-video', 'plain', id) + button('calls', 'Voice call', 'start-call', 'plain', id)) +
    (relayAndroidLayout ? androidChatActions(id) : button('more', 'Conversation actions', 'chat-menu', 'plain', id)), person.group || chat.liveTopic ? '' : id);
  const messages = chat.messages.length
    ? '<div class="day-marker">' + (['Yesterday', 'Monday', 'Sunday'].includes(chat.messages[0].time) ? chat.messages[0].time : 'Today') + '</div>' + chat.messages.map((message, index) => messageMarkup(message, id, index)).join('')
    : '<p class="empty-list">No messages yet.</p>';
  return `${title}<div data-chat-theme="${relayChatTheme(chat)}" class="message-scroll ${state.preferences['Show message wallpaper'] ? '' : 'no-wallpaper'} ${state.preferences['Larger message text'] ? 'large-text' : ''}"><div class="message-stack">${messages}</div></div>
    ${state.blocked.includes(id) ? '<div class="composer blocked-note">You blocked this contact. Use conversation actions to unblock.</div>' : chat.liveTopic ? relayLiveComposer(id) : relayAndroidLayout ? relayAndroidComposer() : `
      <form class="composer" id="message-form" data-composer-chat="${id}">
        ${button('plus', 'Add attachment', 'attach', 'plain')}
        <input type="file" id="attachment" aria-label="Choose attachment">
        <textarea id="message" rows="1" maxlength="2000" placeholder="Write a message…" aria-label="Message"
          enterkeyhint="${state.preferences['Enter to send'] ? 'send' : 'enter'}"></textarea>
        <button class="icon-button primary" type="submit" aria-label="Send message" title="Send message">${icon('send')}</button>
      </form>`}
  `;
}

function storyViewer() {
  const story = state.stories.find(item => item.id === state.story);
  if (!story) return emptyPanel('stories', 'Stories', 'Choose an update to view it.');
  const sequence = storySequence(story);
  const index = sequence.indexOf(story);
  const name = story.person === 'you' ? 'Your story' : people[story.person].name;
  return `${header(name, `<p>${escapeHtml(storyPostingTime(story))}</p>`, avatar(story.person), story.person === 'you' ? button('trash', 'Delete story', 'delete-story', 'plain') : '')}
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
  const backToChats = desktopSettingsOpen() ? button('close', 'Return to Chats', 'desktop-settings-close', 'plain') : '';
  if (!item) return desktopSettingsOpen()
    ? `${header('Settings', '', '', backToChats)}<div class="settings-pane"><div class="settings-card desktop-settings-list">${settingsRows()}</div></div>`
    : emptyPanel('settings', 'Make वार्तालाप yours', 'Choose a setting to view its options.');
  let body = '';
  if (state.setting === 'profile') {
    const username = relayActiveAccount()?.username;
    body = `<div class="info-inner profile-form">${avatar('you')}<form id="profile-form">
      ${relayPhoneRegistration ? `<p class="account-number">${escapeHtml(state.profile.name)}</p>` : ''}
      ${relayPhoneRegistration || username ? `<label>Username${relayPhoneRegistration ? ' (optional)' : ''}<input class="text-field" name="username" value="${escapeHtml(username || '')}"
        maxlength="24" autocomplete="username" autocapitalize="none" spellcheck="false" ${relayPhoneRegistration ? '' : 'required'}></label>` :
        `<label>Name<input class="text-field" name="name" value="${escapeHtml(state.profile.name)}" maxlength="40" required></label>`}
      <label>About<input class="text-field" name="about" value="${escapeHtml(state.profile.about)}" maxlength="80"></label>
      ${relayPhoneRegistration || username ? '<p class="auth-feedback" role="alert"></p>' : ''}
      <button class="primary-button" type="submit">Save profile</button>
    </form></div>`;
  } else if (state.setting === 'language') {
    body = `<p class="setting-description">Choose a language preference for this device. This preview displays English.</p>
      ${['English', 'Hindi', 'Spanish', 'French'].map(language => `<label class="setting-option"><span>${language}</span><input type="radio" name="language" value="${language}" ${state.language === language ? 'checked' : ''}></label>`).join('')}`;
  } else if (state.setting === 'account') {
    body = relayAccountSettings();
  } else if (state.setting === 'devices') {
    body = relayDeviceSettings();
  } else if (state.setting === 'help') {
    body = `<details class="help-item"><summary>How do I select a chat?</summary><p>Press and hold a chat, right-click it, or choose its selection button.</p></details>
      <details class="help-item"><summary>About वार्तालाप</summary><p>${relayPhoneRegistration ? 'Chats stay on your device. Encrypted messages wait up to seven days for delivery. A clock means queued, one tick means sent, two mean delivered and blue ticks mean read.' : 'वार्तालाप is a messaging UI preview.'}</p></details>`;
  } else {
    body = item.fields.map(([label, description]) => `<label class="setting-option"><span><strong>${label}</strong><small>${description}</small></span><input class="switch" type="checkbox" role="switch" data-preference="${label}" ${state.preferences[label] ? 'checked' : ''}></label>`).join('');
    if (state.setting === 'privacy') {
      const blocked = state.blocked;
      body += `<h3 class="list-label">Blocked contacts</h3>${blocked.length ? blocked.map(id => `<div class="setting-option"><span>${escapeHtml(people[id].name)}</span><button class="text-button" type="button" data-action="unblock" data-value="${id}">Unblock</button></div>`).join('') : '<p class="setting-description">No blocked contacts.</p>'}`;
    }
    if (state.setting === 'storage') {
      const count = Object.values(state.chats).reduce((total, chat) =>
        total + chat.messages.filter(message => message.file || message.scene || message.media?.key || message.media?.kind === 'gif').length, 0);
      body += `<p class="setting-description">${count} media items. ${relayAndroidApp
        ? 'Chats and attachments are stored privately on this device. Uninstalling वार्तालाप or clearing app data removes them.'
        : 'Demo chats and media are stored in this browser.'}</p>`;
    }
  }
  const backToSettings = desktopSettingsOpen() ? button('back', 'Back to Settings', 'desktop-settings-index', 'plain') : '';
  return `${header(item.title, '', backToSettings, backToChats)}<div class="settings-pane"><div class="settings-card">${body}</div></div>`;
}

function renderDetail(scrollToEnd = true) {
  const previous = detail.querySelector('#message');
  const draft = previous?.value;
  const chat = previous?.form.dataset.composerChat;
  const wasTyping = previous && document.activeElement === previous;
  const scrollTop = detail.querySelector('.message-scroll')?.scrollTop;
  const views = {chats: conversation, stories: storyViewer, calls: callDetails, settings: settingDetail};
  detail.innerHTML = views[state.tab]();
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
  if (relayPhoneRegistration) relayObserveReadMessages();
}

function render({keepScroll = true, scrollToEnd = true} = {}) {
  relayScheduleExpiry();
  const lastScroll = keepScroll ? sidebar.querySelector('.list')?.scrollTop : 0;
  workspace.classList.toggle('mobile-detail', state.mobileDetail);
  document.body.classList.toggle('reduce-motion', Boolean(state.preferences['Reduce motion']));
  document.querySelector('.profile-shortcut').innerHTML = avatar('you');
  renderSidebar();
  if (lastScroll) sidebar.querySelector('.list').scrollTop = lastScroll;
  navigation.classList.toggle('desktop-navigation', !isPhoneLayout());
  const activeTab = desktopSettingsOpen() ? 'chats' : state.tab;
  navigation.innerHTML = tabs.filter(([id]) => isPhoneLayout() || id !== 'settings').map(([id, name]) =>
    `<button type="button" class="nav-button" data-tab="${id}" ${activeTab === id ? 'aria-current="page"' : ''}>${icon(relayAndroidLayout && id === 'stories' ? 'storyCards' : id)}${name}</button>`).join('');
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
    relayPhoneRegistration ? '' : menuItem('Linked devices', 'menu-setting', 'devices', 'devices'),
    menuItem('Chat shortcuts', 'shortcuts', '', 'pin'),
    relayAndroidLayout ? '' : menuItem('Settings', 'menu-setting', '', 'settings')
  ].join('');
}

function openTab(tab) {
  if (state.tab !== tab) {
    state.search = '';
    state.selecting = false;
    state.selected.clear();
  }
  state.tab = tab;
  if (desktopSettingsOpen()) state.setting = null;
  state.mobileDetail = false;
  render({keepScroll: false});
}

function openChat(id) {
  state.tab = 'chats';
  state.chat = id;
  if (relayPhoneRegistration) relayOpenedRoom = id;
  state.mobileDetail = true;
  state.chats[id] ||= {messages: []};
  state.chats[id].unread = 0;
  saveDemo();
  render();
  if (state.chats[id].liveTopic) relayUpdateLiveStatus();
}

function openSetting(id) {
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
    actions.push(menuItem(state.shortcuts.includes(id) ? 'Remove shortcut' : 'Add shortcut', 'shortcut', id));
    if (!state.chats[id].liveTopic) actions.push(menuItem(people[id].group ? 'View group' : 'View contact', 'contact', id, 'person'));
  }
  actions.push(menuItem(everyone('unread') ? 'Mark read' : 'Mark unread', 'mark-unread', value));
  if (selection) actions.push(menuItem('Select all', 'select-all'));
  actions.push(menuItem(everyone('favorite') ? 'Remove from favorites' : 'Add to favorites', 'favorite', value, 'star'));
  actions.push(menuItem(ids.some(target => state.chats[target].liveTopic) ? 'Clear local history' : 'Clear chat', 'clear-chat', value));
  if (ids.some(target => !people[target].group)) actions.push(menuItem(ids.filter(target => !people[target].group).every(target => state.blocked.includes(target)) ? 'Unblock' : 'Block', 'block', value));
  if (!selection && !state.chats[id].liveTopic) actions.push(menuItem('Delete', 'delete-chat', value, 'trash'));
  return actions.join('');
}

function chatActionMenu(ids, selection = false) {
  showDialog(selection ? 'More chat actions' : people[ids[0]].name, chatActionItems(ids, selection));
}

function androidChatActions(id) {
  return `<div class="android-chat-action-anchor">
    <button class="icon-button plain" type="button" data-action="chat-menu" data-value="${id}"
      aria-label="Conversation actions" aria-controls="android-chat-actions" aria-expanded="false">${icon('more')}</button>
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
  if (relayAndroidLayout) openAndroidChatActions(sidebar.querySelector('#android-selection-actions'));
}

function closeAndroidSections(restoreFocus = false) {
  if (!androidSections.open) return false;
  androidSections.open = false;
  if (restoreFocus) androidSections.querySelector('summary').focus({preventScroll: true});
  return true;
}

function contactPicker(title, action) {
  if (relayPhoneRegistration && action === 'pick-chat') return relayPhoneChatForm(false);
  const contacts = Object.keys(people).filter(id => action !== 'dial' || !people[id].group);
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
    chat.messages.flatMap((message, index) => message.starred ? row({
      visual: avatar(id), title: people[id].name, subtitle: `<span>${escapeHtml(message.text)}</span>`,
      action: 'profile-show-message', value: `${id}:${index}`
    }) : []));
  showDialog('Starred messages', messages.join('') || '<p>Star a message in a conversation to find it here.</p>');
}

function startCall(id, video) {
  showDialog(video ? 'Video call' : 'Voice call', `<div class="dial-card">${avatar(id)}<strong>${escapeHtml(people[id].name)}</strong><p>Start a simulated call and add it to your history.</p>
    <button type="button" class="primary-button" data-action="${video ? 'connect-video' : 'connect-call'}" data-value="${id}">${icon(video ? 'video' : 'calls')}Start demo call</button></div>`);
}

function timeNow() {
  return new Intl.DateTimeFormat('en', {hour: 'numeric', minute: '2-digit'}).format(new Date());
}

function appendChatMessage(id, text, extra = {}, {durable = false, unread = false} = {}) {
  if (!text || !people[id] || state.blocked.includes(id)) return false;
  const chat = state.chats[id] ||= {messages: []};
  const now = Date.now();
  const expiration = relayDisappearingOptions[chat.disappearing];
  const previous = {time: chat.time, updated: chat.updated, unread: chat.unread};
  chat.time = timeNow();
  chat.updated = now;
  if (unread) chat.unread = (chat.unread || 0) + 1;
  chat.messages.push({text, time: chat.time, sent: true, ...extra, ...(expiration ? {expiresAt: now + expiration} : {})});
  if (saveDemo(durable)) return true;
  chat.messages.pop();
  Object.assign(chat, previous);
  return false;
}

function sendMessage(field) {
  if (state.chats[state.chat]?.liveTopic) return relaySendLiveText(field);
  if (!appendChatMessage(state.chat, field.value.trim())) return;
  field.value = '';
  render();
  document.querySelector('#message')?.focus();
}

function showContact(id) {
  const person = people[id];
  if (!person) return;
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

function setBlocked(ids, blocked) {
  const contacts = ids.filter(id => !people[id].group);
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
    if (!relayAndroidLayout) chatActionMenu([...state.selected], true);
    else if (!closeAndroidChatActions(true)) openAndroidChatActions(sidebar.querySelector('#android-selection-actions'));
  },
  'chat-menu': id => {
    if (relayAndroidLayout) {
      if (!closeAndroidChatActions(true)) openAndroidChatActions(detail.querySelector('#android-chat-actions'));
    }
    else if (isPhoneLayout() || relayConnectedAuth || relayPhoneRegistration) chatActionMenu([id]);
    else showDesktopConversationMenu(id);
  },
  filter: filter => {
    state.filter = filter;
    exitSelection();
    sidebar.querySelector('.list').scrollTop = 0;
    sidebar.querySelector(`[data-action="filter"][data-value="${filter}"]`).focus();
  },
  back: () => {
    state.mobileDetail = false;
    render({scrollToEnd: false});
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
  menu: () => showDialog('Menu', mainMenuItems()),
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
  'delete-chat': id => confirmAction('Delete chat', 'Remove the selected conversation and its messages from this demo?', 'confirm-delete', id),
  'confirm-delete': value => {
    const ids = targetChats(value);
    const removed = ids.flatMap(id => state.chats[id]?.messages || []);
    ids.forEach(id => delete state.chats[id]);
    state.shortcuts = state.shortcuts.filter(id => !ids.includes(id));
    for (const list of state.chatLists) list.chats = list.chats.filter(id => !ids.includes(id));
    if (ids.includes(state.chat)) {
      state.chat = null;
      state.mobileDetail = false;
    }
    finishAction('Chat deleted');
    relayDeleteMessageAttachments(removed);
  },
  'clear-chat': id => confirmAction('Clear chat', 'Remove the messages from the selected conversation?', 'confirm-clear', id),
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
    else confirmAction('Block contact', 'Blocked contacts can still appear in your history. Sending messages to them will be disabled in this demo.', 'confirm-block', value);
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
    <button class="primary-button" type="submit">Post story</button></form>`),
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
    announce('Story deleted');
  },
  'call-details': index => {
    state.call = Number(index);
    state.mobileDetail = true;
    render();
  },
  'new-call': () => contactPicker('New call', 'dial'),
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
  'desktop-settings-index': () => {
    state.setting = null;
    renderDetail();
    detail.querySelector('[data-action="setting"]')?.focus({preventScroll: true});
  },
  'desktop-settings-close': () => {
    openTab('chats');
    sidebar.querySelector('[data-action="menu"]')?.focus({preventScroll: true});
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
  if (!androidSections.contains(event.target)) closeAndroidSections();
  const tab = event.target.closest('[data-tab].nav-button, .profile-shortcut');
  if (tab) {
    openTab(tab.dataset.tab);
    if (!closeAndroidSections(true)) navigation.querySelector(`[data-tab="${tab.dataset.tab}"]`)?.focus({preventScroll: true});
    return;
  }
  if (!control) return;
  if (androidSections.contains(control)) closeAndroidSections(true);
  if (control.closest('#android-selection-actions')) closeAndroidChatActions(true);
  const fromAndroidMenu = control.closest('#android-chat-actions') && closeAndroidChatActions(true);
  actions[control.dataset.action]?.(control.dataset.value);
  if (fromAndroidMenu && !dialog.open && document.activeElement === document.body) {
    detail.querySelector('.android-chat-action-anchor > button')?.focus({preventScroll: true});
  }
});

document.addEventListener('focusin', event => {
  if (!event.target.closest('.android-chat-action-anchor') && !isLongPressRelease()) closeAndroidChatActions();
  if (!androidSections.contains(event.target)) closeAndroidSections();
});

const formActions = {
  'message-form': form => sendMessage(form.querySelector('textarea')),
  'profile-form': dataForm => {
    if (dataForm.elements.username) return relayUpdatePhoneUsername(dataForm, true);
    const data = new FormData(dataForm);
    const name = data.get('name').trim();
    if (!name) return;
    state.profile = {name, about: data.get('about').trim()};
    saveDemo();
    render();
    announce('Profile saved');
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
  if (event.target.id === 'search') {
    state.search = event.target.value;
    sidebar.querySelector('#chat-list').innerHTML = chatRows();
  }
  if (event.target.id === 'message') {
    event.target.style.height = 'auto';
    event.target.style.height = `${event.target.scrollHeight + 2}px`;
  }
});

document.addEventListener('change', event => {
  const input = event.target;
  if (input.dataset.preference) {
    state.preferences[input.dataset.preference] = input.checked;
    document.body.classList.toggle('reduce-motion', Boolean(state.preferences['Reduce motion']));
    saveDemo();
  } else if (input.id === 'relay-new-device-check') {
    relayToggleDeviceCheck(input);
  } else if (input.name === 'language') {
    state.language = input.value;
    saveDemo();
    announce('Language preference saved');
  } else if (input.id === 'attachment' && input.files[0]) {
    const file = input.files[0];
    input.value = '';
    relaySendSelectedFile(relayComposerTarget(), file, 'file');
  }
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && (closeAndroidChatActions(true) || closeAndroidSections(true))) {
    event.preventDefault();
    return;
  }
  if (relayAndroidLayout && (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10'))) {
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
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
});

document.querySelector('#logo').innerHTML = icon('logo');

if (relayAndroidApp) {
  window.relayAndroidBack = () => {
    if (dialog.open) dialog.close();
    else if (closeAndroidChatActions(true) || closeAndroidSections(true)) return true;
    else if (state.selecting) exitSelection();
    else if (state.mobileDetail) actions.back();
    else if (state.tab !== 'chats') openTab('chats');
    else return false;
    return true;
  };
}
