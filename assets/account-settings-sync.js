'use strict';

const syncedPreferenceKeys = ['Enter to send','Show message wallpaper','Show online status','Read receipts',
  'Call alerts','Auto-download media','Larger message text','Reduce motion','Chat color'];

function relayInitialAccountSettings() {
  const settings = {};
  for (const key of syncedPreferenceKeys) {
    if (state.preferences[key] !== undefined) settings[key] = state.preferences[key];
  }
  const about = state.profile.about || '';
  if (!relayProfileTextState(about, 'about').error) settings.About = about;
  settings.Lists = relaySyncedLists(state.chatLists);
  return settings;
}

function relaySyncedLists(lists) {
  return lists.map(list => ({id:list.id,name:list.name,chats:list.chats.filter(key => key.startsWith('live-'))}));
}

function relayQueueAccountSetting(key, value) {
  relayQueueAccountSettings({[key]: value});
}

function relayQueueAccountSettings(settings) {
  if (!relayPhoneRegistration || !relaySession) return;
  Object.assign(state.settingsOutbox, structuredClone(settings));
  saveDemo(true);
  relaySyncAccountSettings(relayLiveConnection,true);
}

function relayQueueChatLists() {
  relayQueueAccountSetting('Lists',relaySyncedLists(state.chatLists));
}

async function relaySyncAccountSettings(connection, force = false) {
  if (!relayPhoneRegistration || !relayIdentity || !relayIsLiveConnection(connection) || !navigator.onLine) return;
  if (connection.loadingAccountSettings) {
    if (force) connection.accountSettingsRetry = true;
    return;
  }
  if (!force && connection.accountSettingsNext > Date.now() && !Object.keys(state.settingsOutbox).length) return;
  connection.loadingAccountSettings = true;
  connection.accountSettingsNext = Date.now() + 15000;
  const pending = {...state.settingsOutbox};
  try {
    const result = await relaySupabaseRequest('/rest/v1/rpc/vartalap_account_settings', {
      method:'POST',
      body:{account_key:relayIdentity.secret,initial:connection.hasAccountSettings ? {} : relayInitialAccountSettings(),changes:pending}
    });
    if (!relayIsLiveConnection(connection)) return;
    connection.hasAccountSettings = true;
    let changed = false;
    let outboxChanged = false;
    for (const [key,value] of Object.entries(pending)) {
      if (state.settingsOutbox[key] === value) {
        delete state.settingsOutbox[key];
        outboxChanged = true;
      }
    }
    const accessible = {...result,...state.settingsOutbox};
    const sharedPresence = relayPresenceSharing();
    for (const key of syncedPreferenceKeys) {
      if (Object.hasOwn(accessible,key) && state.preferences[key] !== accessible[key]) {
        state.preferences[key] = accessible[key];
        changed = true;
      }
    }
    if (typeof accessible['Profile name'] === 'string' && state.profile.profileName !== accessible['Profile name']) {
      state.profile.profileName = accessible['Profile name'];
      changed = true;
    }
    if (typeof accessible.About === 'string' && state.profile.about !== accessible.About) {
      state.profile.about = accessible.About;
      changed = true;
    }
    if (Array.isArray(accessible.Lists)) {
      const lists = accessible.Lists.map(list => ({
        id:list.id,name:list.name,chats:list.chats.filter(key => !connection.retiredChats?.has(key))
      }));
      if (JSON.stringify(lists) !== JSON.stringify(state.chatLists)) {
        state.chatLists = lists;
        if (state.filter.startsWith('list-') && !lists.some(list => list.id === state.filter)) state.filter = 'all';
        changed = true;
      }
    }
    if (changed || outboxChanged) saveDemo(true);
    if (changed) {
      if (sharedPresence !== relayPresenceSharing()) {
        if (!relayPresenceSharing()) relayStopTyping(connection);
        relayRefreshPhonePresence(connection,true);
      }
      render({scrollToEnd:false});
    }
  } catch {
    // Keep local edits to retry on the next authenticated sync.
  } finally {
    connection.loadingAccountSettings = false;
    if (connection.accountSettingsRetry) {
      connection.accountSettingsRetry = false;
      relaySyncAccountSettings(connection,true);
    }
  }
}
