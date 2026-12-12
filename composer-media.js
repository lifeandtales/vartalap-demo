Object.assign(paths, {
  sticker: '<path d="M5 4h14a1 1 0 0 1 1 1v9l-6 6H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z"/><path d="M14 20v-4a2 2 0 0 1 2-2h4M8 9h.01M14 9h.01m-6 4c1.5 1.5 3 1.5 4 0"/>',
  paperclip: '<path d="M9 12.5 14 7a2.9 2.9 0 0 1 4.4 3.7l-7 7.8a4.6 4.6 0 0 1-6.8-6.2l7.2-8M8.4 14.8a1.3 1.3 0 0 0 1.9 1.7l5.4-6"/>',
  chatCamera: '<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="3.4"/>',
  mic: '<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11v1a7 7 0 0 0 14 0v-1m-7 8v3m-3 0h6"/>',
  locationPin: '<path d="M19 10c0 5-7 10-7 10s-7-5-7-10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2.3"/>'
});

const relayComposerLimit = 25 * 1024 * 1024;
const relayComposerStickers = {
  heart: {label: 'Love', symbol: '♥'},
  spark: {label: 'Nice!', symbol: '✦'},
  hello: {label: 'Hello!', symbol: '👋'},
  party: {label: 'Celebrate', symbol: '🎉'}
};
const relayComposerGifs = {heart: 'Pulsing heart', spark: 'Twinkling star'};

function relayAndroidComposer() {
  return `<form class="composer android-composer" id="message-form" data-composer-chat="${state.chat}">
    <div class="android-message-field">
      ${button('sticker', 'Stickers and GIFs', 'composer-stickers', 'plain composer-art', 'stickers')}
      <textarea id="message" rows="1" maxlength="2000" placeholder="Message…" aria-label="Message"
        enterkeyhint="${state.preferences['Enter to send'] ? 'send' : 'enter'}"></textarea>
      ${button('paperclip', 'Attachments', 'composer-attachments', 'plain')}
      ${button('chatCamera', 'Camera and gallery', 'composer-camera', 'plain')}
    </div>
    ${button('mic', 'Record voice note', 'composer-voice', 'primary composer-mic')}
    <button class="icon-button primary composer-send" type="submit" aria-label="Send message" title="Send message">${icon('send')}</button>
  </form>`;
}

function relayComposerTarget() {
  return {account: relayActiveAccount()?.id, chat: state.chat};
}

function relayComposerCanSend(target) {
  return !!target.account && target.account === relayActiveAccount()?.id &&
    !!state.chats[target.chat] && !state.blocked.includes(target.chat);
}

function relayComposerSend(target, text, media) {
  return relayComposerSendMessages(target, [{text, media}]);
}

function relayComposerSendMessages(target, messages) {
  if (!relayComposerCanSend(target)) return false;
  const firstIndex = state.chats[target.chat].messages.length;
  if (state.chats[target.chat].liveTopic) {
    if (!relayPhoneRegistration || !relayQueueLiveMessages(target.chat, messages)) return false;
  } else if (!appendChatMessages(target.chat, messages)) return false;
  // An asynchronous picker can finish after the conversation view has changed.
  if (state.tab === 'chats' && state.chat === target.chat) {
    stageSentMessage(target.chat, detail.querySelector('.composer'), state.chats[target.chat].messages[firstIndex]);
    render();
  }
  else {
    relayScheduleExpiry();
    if (sidebar.dataset.tab === 'chats') renderSidebar();
  }
  return true;
}

let relayMediaDatabase;
function relayMediaStore(method, ...args) {
  relayMediaDatabase ||= new Promise((resolve, reject) => {
    const opening = indexedDB.open('relay-chat-media', 1);
    opening.onupgradeneeded = () => opening.result.createObjectStore('attachments');
    opening.onsuccess = () => resolve(opening.result);
    opening.onerror = () => {
      relayMediaDatabase = null;
      reject(opening.error);
    };
  });
  return relayMediaDatabase.then(database => new Promise((resolve, reject) => {
    const transaction = database.transaction('attachments', method === 'get' ? 'readonly' : 'readwrite');
    const request = transaction.objectStore('attachments')[method](...args);
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error);
  }));
}

const relayMediaWrites = new Map();
if (relayAndroidApp && window.RelayMedia) {
  window.RelayMedia.onmessage = ({data}) => {
    const separator = data.indexOf(':');
    const key = data.slice(separator + 1);
    relayMediaWrites.get(key)?.(data.slice(0, separator) === 'ok');
  };
}

function relayNativeMediaCommand(action, properties = {}) {
  window.RelayMedia?.postMessage(JSON.stringify({action, ...properties}));
}

async function relayWriteChatMedia(key, file) {
  if (!relayAndroidApp) return relayMediaStore('put', file, key);
  if (!window.RelayMedia) throw Error('Update Android System WebView to save media on this device.');
  const header = new TextEncoder().encode(JSON.stringify({key}));
  const length = new DataView(new ArrayBuffer(4));
  length.setUint32(0, header.length);
  const packet = await new Blob([length, header, file]).arrayBuffer();
  await new Promise((resolve, reject) => {
    const finish = success => {
      clearTimeout(timeout);
      relayMediaWrites.delete(key);
      if (success) resolve();
      else reject(Error('The attachment could not be saved on this device.'));
    };
    const timeout = setTimeout(() => finish(false), 20000);
    relayMediaWrites.set(key, finish);
    try {
      window.RelayMedia.postMessage(packet);
    } catch {
      finish(false);
    }
  });
}

async function relayReadChatMedia(key, mimeType) {
  if (!relayAndroidApp) return relayMediaStore('get', key);
  const response = await fetch('/relay-private-media/' + key);
  if (!response.ok) return null;
  const blob = await response.blob();
  return blob.slice(0, blob.size, mimeType);
}

async function relayDeleteChatMedia(key) {
  if (!relayAndroidApp) await relayMediaStore('delete', key);
  else relayNativeMediaCommand('delete', {key});
}

function relayDeleteMessageAttachments(messages) {
  const account = relayActiveAccount()?.id;
  if (!account) return;
  for (const message of messages) {
    const key = message.media?.key;
    if (key?.startsWith(account + '/')) relayDeleteChatMedia(key).catch(() => {});
  }
}

async function relayStoreChatFile(target, file, kind, name) {
  return relayStoreChatFiles(target, [{file, kind, name}]);
}

async function relayStoreChatFiles(target, items) {
  const prepared = items.map(({file, kind, name}) => {
    if (!file.size) throw Error('An attachment is empty.');
    if (file.size > relayComposerLimit) throw Error('Choose files under 25 MB each.');
    const mimeType = file.type || {image: 'image/jpeg', video: 'video/mp4', audio: 'audio/mpeg'}[kind] || 'application/octet-stream';
    return {file, text: name, media: relayMediaDescriptor({kind, mimeType, size: file.size})};
  });
  const visuals = prepared.filter(({media}) => relayIsVisualMedia(media));
  if (visuals.length > 1) {
    const id = relayId();
    visuals.forEach(({media}, position) => { media.album = {id, position}; });
  }
  const written = [];
  try {
    for (const {file, media} of prepared) {
      if (!relayComposerCanSend(target)) throw Error('This conversation is unavailable.');
      media.key = `${target.account}/${media.kind}/${relayId()}`;
      written.push(media.key);
      await relayWriteChatMedia(media.key, file.slice(0, file.size, media.mimeType));
    }
    if (!relayComposerSendMessages(target, prepared.map(({text, media}) => ({text, media})))) {
      throw Error('This conversation is unavailable.');
    }
  } catch (error) {
    await Promise.allSettled(written.map(relayDeleteChatMedia));
    throw error;
  }
}

function relayComposerSticker(symbol, name, label = false) {
  return `<span class="composer-sticker sticker-${name}" ${label ? `role="img" aria-label="${relayComposerStickers[name].label}"` : 'aria-hidden="true"'}>${symbol}</span>`;
}

function relayComposerMessage({media, text}, index, more = 0) {
  if (media.kind === 'sticker' && Object.hasOwn(relayComposerStickers, media.name)) {
    return relayComposerSticker(relayComposerStickers[media.name].symbol, media.name, true);
  }
  if (media.kind === 'gif' && Object.hasOwn(relayComposerGifs, media.name)) {
    return `<img class="composer-gif" src="assets/gif-${media.name}.gif" alt="${relayComposerGifs[media.name]}" width="86" height="86">`;
  }
  if (media.kind === 'location' && Number.isFinite(media.latitude) && Number.isFinite(media.longitude)) {
    const coordinates = `${media.latitude}, ${media.longitude}`;
    const map = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(coordinates);
    return `<a class="composer-location" href="${map}">${icon('locationPin')}<span><b>${escapeHtml(text)}</b><small>${coordinates}</small></span></a>`;
  }
  if (typeof media.key !== 'string') return `<p>${escapeHtml(text)}</p>`;
  if (relayIsVisualMedia(media) && Number.isInteger(index)) return relayVisualMediaButton({media, text}, index, more);
  return `<div class="chat-media" data-media-key="${escapeHtml(media.key)}" data-media-kind="${escapeHtml(media.kind)}" data-media-type="${escapeHtml(media.mimeType || '')}" data-media-filename="${escapeHtml(text)}">
    <span class="chat-media-preview" aria-busy="true">Loading attachment…</span>
  </div>`;
}

function relayChatPreviewText(message) {
  const labels = {image:'Photo', video:'Video', audio:'Audio', file:'Attachment', sticker:'Sticker', gif:'GIF'};
  return Object.hasOwn(labels, message.media?.kind) ? labels[message.media.kind] : message.text;
}

const relayChatMediaUrls = new Map();
let relayAttachmentObserver;
function relayLoadChatMedia(container) {
  relayAttachmentObserver?.disconnect();
  for (const [element, url] of relayChatMediaUrls) {
    if (element.isConnected) continue;
    URL.revokeObjectURL(url);
    relayChatMediaUrls.delete(element);
  }
  const account = relayActiveAccount()?.id;
  if (!account) return;
  const prepare = element => {
    const {mediaKey, mediaKind, mediaType, mediaFilename} = element.dataset;
    const preview = element.querySelector('.chat-media-preview');
    const name = mediaFilename || 'Attachment';
    const label = relayChatPreviewText({media:{kind:mediaKind},text:'Attachment'});
    const unavailable = () => {
      preview.setAttribute('aria-busy', 'false');
      preview.textContent = 'Preview unavailable';
    };
    if (!mediaKey.startsWith(account + '/') || !/^[a-f0-9]{32}\/(image|audio|video|file)\/[a-f0-9]{32}$/.test(mediaKey)) {
      unavailable();
      return;
    }
    if (mediaKind === 'file' && relayAndroidApp) {
      const save = document.createElement('button');
      save.type = 'button';
      save.className = 'text-button chat-media-save';
      save.textContent = 'Save a copy';
      save.addEventListener('click', () => {
        if (relayActiveAccount()?.id === account) relayNativeMediaCommand('export', {key: mediaKey, name});
      });
      preview.replaceChildren(save);
      preview.setAttribute('aria-busy', 'false');
      return;
    }
    relayReadChatMedia(mediaKey, mediaType).then(file => {
      if (!element.isConnected || relayActiveAccount()?.id !== account) return;
      if (!file) return unavailable();
      const tag = {image: 'img', video: 'video', audio: 'audio'}[mediaKind];
      const url = URL.createObjectURL(file);
      relayChatMediaUrls.set(element, url);
      const control = document.createElement(tag || 'a');
      if (tag) {
        if (tag === 'img') control.alt = label;
        else {
          control.controls = !element.matches('button');
          control.preload = 'metadata';
          control.setAttribute('aria-label', label);
          if (tag === 'video') control.playsInline = true;
        }
        control.addEventListener(tag === 'img' ? 'load' : 'loadedmetadata', () => {
          preview.setAttribute('aria-busy', 'false');
          if (element.matches('button')) relaySizeMediaPreview(element, control);
        }, {once: true});
        control.addEventListener('error', unavailable, {once: true});
        control.src = tag === 'video' && element.matches('button') ? url + '#t=0.01' : url;
      } else {
        control.href = url;
        control.download = name;
        control.textContent = 'Download file';
        preview.setAttribute('aria-busy', 'false');
      }
      preview.replaceChildren(control);
    }).catch(() => { if (element.isConnected) unavailable(); });
  };
  const elements = container.querySelectorAll('[data-media-key]');
  if (!elements.length) return;
  const scroll = container.querySelector('.message-scroll');
  if (!scroll || !window.IntersectionObserver) {
    elements.forEach(prepare);
    return;
  }
  relayAttachmentObserver = new IntersectionObserver((entries, observer) => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting || !target.isConnected) continue;
      observer.unobserve(target);
      prepare(target);
    }
  }, {root: scroll, rootMargin: '280px 0px'});
  elements.forEach(element => relayAttachmentObserver.observe(element));
}

const relayComposerSources = {
  file: {accept: '*/*'},
  audio: {accept: 'audio/*'},
  gallery: {accept: 'image/*,video/*'},
  photo: {accept: 'image/*', capture: true},
  video: {accept: 'video/*', capture: true}
};

let relayPendingFile;
let relaySavingFile = false;
async function relaySendSelectedFiles(target, files, source) {
  // Camera providers and older devices sometimes omit the content type.
  try {
    const items = files.map(file => {
      const family = file.type.split('/')[0];
      const fallback = {photo: 'image', video: 'video', audio: 'audio'}[source];
      const kind = ['image', 'video', 'audio'].includes(family) ? family : (file.type ? 'file' : fallback || 'file');
      return {file, kind, name: file.name || 'Attachment'};
    });
    await relayStoreChatFiles(target, items);
    announce(files.length === 1 ? 'Attachment added' : `${files.length} attachments added`);
  } catch (error) {
    announce(relayComposerFileError(error));
  }
}

function relayChooseChatFile(source) {
  const target = relayComposerTarget();
  const settings = relayComposerSources[source];
  if (!settings || !relayComposerCanSend(target)) return;
  if (relaySavingFile) {
    announce('The previous attachment is still being saved.');
    return;
  }
  relayPendingFile?.remove();
  const input = document.createElement('input');
  relayPendingFile = input;
  input.type = 'file';
  input.hidden = true;
  input.accept = settings.accept;
  input.multiple = source === 'gallery';
  if (settings.capture) input.setAttribute('capture', 'environment');
  const cleanup = () => {
    if (relayPendingFile === input) relayPendingFile = null;
    input.remove();
  };
  input.addEventListener('cancel', cleanup, {once: true});
  input.addEventListener('change', async () => {
    const files = [...input.files];
    cleanup();
    if (!files.length) return;
    relaySavingFile = true;
    try {
      await relaySendSelectedFiles(target, files, source);
    } finally {
      relaySavingFile = false;
      if (settings.capture) relayNativeMediaCommand('release-capture');
    }
  }, {once: true});
  dialog.close();
  document.body.append(input);
  input.click();
}

function relayComposerFileError(error) {
  return error.constructor === Error ? error.message : 'The attachment could not be saved on this device.';
}

function relayComposerArt(tab) {
  const isGif = tab === 'gifs';
  const items = Object.entries(isGif ? relayComposerGifs : relayComposerStickers).map(([key, item]) =>
    `<button type="button" class="composer-art-choice" data-action="${isGif ? 'composer-send-gif' : 'composer-send-sticker'}" data-value="${key}">
      ${isGif ? `<img src="assets/gif-${key}.gif" width="52" height="52" alt="">` : relayComposerSticker(item.symbol, key)}
      <span>${isGif ? item : item.label}</span>
    </button>`).join('');
  showDialog('Stickers and GIFs', `<div class="composer-art-tabs" role="group" aria-label="Media type">
    <button type="button" class="text-button" data-action="composer-stickers" data-value="stickers" aria-pressed="${!isGif}">Stickers</button>
    <button type="button" class="text-button" data-action="composer-stickers" data-value="gifs" aria-pressed="${isGif}">GIFs</button>
    </div><div class="composer-art-grid">${items}</div>`);
  dialog.querySelector('[aria-pressed="true"]').focus();
}

function relaySendComposerArt(kind, name) {
  const items = kind === 'gif' ? relayComposerGifs : relayComposerStickers;
  if (!Object.hasOwn(items, name)) return;
  dialog.close();
  relayComposerSend(relayComposerTarget(), kind === 'gif' ? items[name] : items[name].label, {kind, name});
}

function relayComposerLocation() {
  showDialog('Attach location', `<form id="composer-location-form" class="dialog-body composer-location-form">
    <label>Place name <input name="label" maxlength="120" autocomplete="off" placeholder="Optional"></label>
    <label>Latitude <input type="number" name="latitude" min="-90" max="90" step="any" required inputmode="decimal"></label>
    <label>Longitude <input type="number" name="longitude" min="-180" max="180" step="any" required inputmode="decimal"></label>
    <div class="dialog-actions"><button class="primary-button" type="submit">${icon('locationPin')}Send location</button></div>
  </form>`);
}

let relayVoice;
function relayCloseVoice(recording) {
  if (!recording || relayVoice !== recording) return;
  relayVoice = null;
  clearTimeout(recording.limit);
  if (recording.url) URL.revokeObjectURL(recording.url);
  if (recording.recorder?.state === 'recording') recording.recorder.stop();
  recording.stream?.getTracks().forEach(track => track.stop());
}

function relayVoicePanel() {
  if (!relayVoice) return;
  const recording = relayVoice;
  const playing = recording.blob
    ? `<audio controls src="${recording.url}" aria-label="Voice note preview"></audio>
       <p class="form-feedback" role="alert"></p>
       <div class="dialog-actions"><button class="primary-button" type="button" data-action="composer-send-voice">Send voice note</button></div>`
    : recording.recorder
      ? '<p role="status">Recording…</p><div class="dialog-actions"><button class="primary-button" type="button" data-action="composer-stop-voice">Stop recording</button></div>'
      : '<p role="status">Waiting for microphone…</p>';
  showDialog('Voice note', `<div class="composer-voice-panel">${playing}</div>`);
}

async function relayStartVoice() {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
    announce('Voice recording is unavailable in this browser.');
    return;
  }
  relayCloseVoice(relayVoice);
  const recording = {target: relayComposerTarget(), chunks: []};
  relayVoice = recording;
  relayVoicePanel();
  try {
    const stream = await navigator.mediaDevices.getUserMedia({audio: true});
    if (relayVoice !== recording || !dialog.open || !dialog.querySelector('.composer-voice-panel')) {
      stream.getTracks().forEach(track => track.stop());
      relayCloseVoice(recording);
      return;
    }
    recording.stream = stream;
    const recorder = new MediaRecorder(stream);
    recording.recorder = recorder;
    recorder.ondataavailable = event => { if (event.data.size) recording.chunks.push(event.data); };
    recorder.onerror = () => {
      if (relayVoice !== recording) return;
      relayCloseVoice(recording);
      dialog.close();
      announce('The voice note could not be recorded.');
    };
    recorder.onstop = () => {
      stream.getTracks().forEach(track => track.stop());
      clearTimeout(recording.limit);
      if (relayVoice !== recording || !dialog.open) return;
      recording.blob = new Blob(recording.chunks, {type: recorder.mimeType});
      recording.chunks = [];
      if (!recording.blob.size) {
        relayCloseVoice(recording);
        dialog.close();
        announce('No audio was recorded.');
        return;
      }
      recording.url = URL.createObjectURL(recording.blob);
      relayVoicePanel();
    };
    recorder.start();
    recording.limit = setTimeout(() => {
      if (recorder.state === 'recording') recorder.stop();
    }, 5 * 60 * 1000);
    relayVoicePanel();
  } catch {
    if (relayVoice !== recording) return;
    relayCloseVoice(recording);
    dialog.close();
    announce('Microphone access is needed to record a voice note.');
  }
}

Object.assign(actions, {
  'composer-stickers': relayComposerArt,
  'composer-send-sticker': name => relaySendComposerArt('sticker', name),
  'composer-send-gif': name => relaySendComposerArt('gif', name),
  'composer-attachments': () => showDialog('Attachments', [
    menuItem('File', 'composer-file', 'file', 'paperclip'),
    menuItem('Audio file', 'composer-file', 'audio', 'mic'),
    menuItem('Location', 'composer-location', '', 'locationPin')
  ].join('')),
  'composer-camera': () => showDialog('Camera and gallery', [
    menuItem('Take photo', 'composer-file', 'photo', 'chatCamera'),
    menuItem('Record video', 'composer-file', 'video', 'video'),
    menuItem('Choose from gallery', 'composer-file', 'gallery', 'sticker')
  ].join('')),
  'composer-location': relayComposerLocation,
  'composer-file': relayChooseChatFile,
  'composer-voice': relayStartVoice,
  'composer-stop-voice': () => {
    if (relayVoice?.recorder?.state === 'recording') relayVoice.recorder.stop();
  },
  'composer-send-voice': async () => {
    const recording = relayVoice;
    if (!recording?.blob || recording.saving) return;
    recording.saving = true;
    const send = dialog.querySelector('[data-action="composer-send-voice"]');
    const feedback = dialog.querySelector('.composer-voice-panel .form-feedback');
    feedback.textContent = '';
    send.disabled = true;
    try {
      await relayStoreChatFile(recording.target, recording.blob, 'audio', 'Voice note');
      if (relayVoice === recording) {
        relayCloseVoice(recording);
        dialog.close();
      }
      announce('Voice note added');
    } catch (error) {
      recording.saving = false;
      send.disabled = false;
      if (feedback.isConnected) feedback.textContent = relayComposerFileError(error);
    }
  }
});

formActions['composer-location-form'] = form => {
  const data = new FormData(form);
  const target = relayComposerTarget();
  const latitude = Number(data.get('latitude'));
  const longitude = Number(data.get('longitude'));
  const label = data.get('label').trim() || 'Shared location';
  dialog.close();
  relayComposerSend(target, label, {kind: 'location', latitude, longitude});
};

document.addEventListener('input', event => {
  if (event.target.matches('.android-composer #message')) {
    event.target.form.classList.toggle('has-message', !!event.target.value.trim());
  }
});
dialog.addEventListener('close', () => {
  if (!dialog.open || !dialog.querySelector('.composer-voice-panel')) relayCloseVoice(relayVoice);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && relayVoice?.recorder?.state === 'recording') relayVoice.recorder.stop();
});
