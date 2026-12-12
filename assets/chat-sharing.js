'use strict';

function shareTargets(except, direct = false) {
  return Object.keys(state.chats).filter(key => key !== except && !state.chats[key].hiddenLocally && people[key] && !chatIsLocked(key) &&
    !state.blocked.includes(key) && (!direct || !people[key].group) &&
    (!relayPhoneRegistration || state.chats[key].liveMembers?.length));
}

// The picker holds the actual message rather than an array index that can
// change while an attachment is being read or a disappearing message expires.
function chooseShareTarget(message, source = state.chat) {
  chooseShareTargets([message],source);
}

function chooseShareTargets(messages, source = state.chat, album = false) {
  const targets = shareTargets(source);
  showDialog(source ? 'Forward to' : 'Send photo to', targets.map(key => row({
    visual:avatar(key), title:people[key].name, subtitle:'', action:'send-copy', value:key
  })).join('') || '<p>Start another chat to share this with someone.</p>');
  const account = relayActiveAccount()?.id;
  dialog.querySelectorAll('[data-action="send-copy"]').forEach(button => {
    button.onclick = async () => {
      const chat = button.dataset.value;
      const target = {account, chat};
      const allowed = message => relayComposerCanSend(target) && !chatIsLocked(chat) &&
        (!source || (!chatIsLocked(source) && state.chats[source]?.messages.includes(message)));
      if (!messages.every(allowed)) return dialog.close();
      dialog.querySelectorAll('[data-action="send-copy"]').forEach(b => b.disabled = true);
      let sent = 0;
      try {
        if (album) {
          const items = [];
          for (const message of messages) {
            if (!allowed(message) || !button.isConnected || !dialog.open) throw Error();
            const file = await relayReadChatMedia(message.media.key, message.media.mimeType);
            if (!file) throw Error();
            items.push({file, kind: message.media.kind, name: message.text});
          }
          if (!messages.every(allowed) || !button.isConnected || !dialog.open) throw Error();
          await relayStoreChatFiles(target, items);
          sent = messages.length;
        } else {
          for (const message of messages) {
            if (!allowed(message) || !button.isConnected || !dialog.open) throw Error();
            if (message.media?.key || message.photo) {
              const file = message.photo || await relayReadChatMedia(message.media.key, message.media.mimeType);
              if (!file || !allowed(message) || !button.isConnected || !dialog.open) throw Error();
              await relayStoreChatFile(target, file, message.media?.kind || 'image', message.text);
            } else if (!relayComposerSend(target, message.text, message.media)) throw Error();
            sent++;
          }
        }
        announce(messages.length === 1 ? 'Added to ' + people[chat].name : 'Forwarded ' + sent + ' messages');
      } catch { announce(sent ? 'Forwarded ' + sent + ' of ' + messages.length + ' messages' : 'Could not forward the messages'); }
      if (button.isConnected && dialog.open) dialog.close();
    };
  });
}

paths.forward = '<path d="M13 5l8 7-8 7v-4c-5 0-7 1-10 4 1-7 4-10 10-10z"/>';
actions.forward = index => {
  const message = state.chats[state.chat]?.messages[index];
  if (message && !chatIsLocked(state.chat)) chooseShareTarget(message);
};

function updateAudience() {
  const choices = shareTargets(null, true);
  if (!choices.length) return '<p>Start a direct chat to share an update.</p>';
  return `<fieldset class="update-targets"><legend>Share for 24 hours with</legend>${choices.map(key =>
    `<label><input type="checkbox" name="target" value="${key}">${avatar(key)}<span>${escapeHtml(people[key].name)}</span></label>`).join('')}</fieldset>
    <p class="form-feedback" role="alert"></p>`;
}

function postPrivateUpdate(form, text) {
  const valid = shareTargets(null, true);
  const targets = new FormData(form).getAll('target').filter(key => valid.includes(key));
  if (!targets.length) {
    const feedback = form.querySelector('.form-feedback');
    if (feedback) feedback.textContent = 'Choose at least one person.';
    return;
  }
  const postedAt = Date.now();
  const story = {id:crypto.randomUUID(), person:'you', scene:'text', text, postedAt,
    expiresAt:postedAt + 86400000, viewed:true, targets};
  state.stories.unshift(story);
  if (!saveDemo(true)) {
    state.stories.shift();
    return announce('Could not save the update');
  }
  dialog.close();
  openStory(story.id);
  flushPrivateUpdates(relayLiveConnection);
}

async function flushPrivateUpdates(connection) {
  if (!relayIsLiveConnection(connection) || connection.posting) return;
  connection.posting = true;
  try {
    for (const story of state.stories) {
      if (!story.targets?.length || story.person !== 'you' || story.expiresAt <= Date.now()) continue;
      for (const key of [...story.targets]) {
        if (!relayIsLiveConnection(connection) || !state.stories.includes(story)) return;
        const chat = state.chats[key];
        const peer = chat?.liveMembers?.[0];
        const route = connection.channels.get(key)?.get(peer)?.outbound;
        if (!route || state.blocked.includes(key) || people[key]?.group) continue;
        try {
          const sent = await relaySendPhonePacket(connection, key, route, peer, 'chat-text',
            {id:story.id, update:story.text, postedAt:story.postedAt});
          if (sent && relayIsLiveConnection(connection)) {
            story.targets = story.targets.filter(item => item !== key);
            saveDemo(true);
          }
        } catch { /* Keep unsent recipients for the next connection. */ }
      }
    }
  } finally { connection.posting = false; }
}

function savePrivateUpdate(key, body) {
  if (people[key]?.group || state.blocked.includes(key) || typeof body.update !== 'string' ||
      !body.update.trim() || body.update.length > 160 || !Number.isSafeInteger(body.postedAt) ||
      body.postedAt > Date.now() + 60000) return false;
  const expiresAt = body.postedAt + 86400000;
  const id = key + '-' + body.id;
  if (expiresAt <= Date.now() || state.stories.some(s => s.id === id)) return true;
  state.stories.unshift({id, person:key, scene:'text', text:body.update, postedAt:body.postedAt, expiresAt, viewed:false});
  if (!saveDemo(true)) { state.stories.shift(); return false; }
  relayScheduleExpiry();
  if (state.tab === 'stories') renderSidebar();
  return true;
}
