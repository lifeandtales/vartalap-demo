'use strict';

paths.play = '<path d="m8 5 12 7-12 7z" fill="currentColor" stroke="none"/>';

function relayIsVisualMedia(media) {
  return media?.kind === 'image' || media?.kind === 'video';
}

const relayMediaSizeNumber = new Intl.NumberFormat(undefined, {maximumFractionDigits: 1});

function relayMediaSizeLabel(bytes) {
  if (!Number.isSafeInteger(bytes) || bytes <= 0) return '';
  const units = ['B', 'KB', 'MB', 'GB'];
  let size = bytes;
  let unit = 0;
  while (size >= 1000 && unit < units.length - 1) {
    size /= 1000;
    unit++;
  }
  return relayMediaSizeNumber.format(size) + ' ' + units[unit];
}

function relayMediaCardFooter(message, status = message, bytes = message.media?.size) {
  const size = relayMediaSizeLabel(bytes);
  return `<div class="media-card-footer">${size ? `<span class="media-size">${size}</span>` : ''}
    ${relayMessageTime(message, status)}</div>`;
}

function relayMediaAlbumKey(message) {
  if (!relayIsVisualMedia(message.media) || !message.media.key || !message.media.album?.id) return null;
  const sender = message.sent ? 'self' : message.liveSender || 'local';
  return sender + ':' + message.media.album.id;
}

function relayMediaCards(messages) {
  const cards = [];
  const albums = new Map();
  messages.forEach((message, index) => {
    const album = relayMediaAlbumKey(message);
    const entry = {message, index};
    const entries = albums.get(album);
    if (entries) {
      entries.push(entry);
    } else {
      const card = [entry];
      if (album) albums.set(album, card);
      cards.push(card);
    }
  });
  for (const entries of albums.values()) {
    entries.sort((a, b) => a.message.media.album.position - b.message.media.album.position);
  }
  return cards;
}

function relayAlbumMarkup(entries, chat) {
  const first = entries[0].message;
  const shown = entries.slice(0, 4);
  const sent = entries.map(({message}) => message).filter(message => message.delivery);
  const status = sent.find(message => message.delivery.waiting.some(peer => !message.delivery.submitted?.includes(peer))) ||
    sent.find(message => message.delivery.waiting.length) ||
    sent.find(message => message.delivery.read?.length !== message.delivery.total) || first;
  return `<div class="media-album${first.sent ? ' sent' : ''}" role="group" aria-label="${entries.length} media items">
    ${first.liveId && !first.sent && people[chat].group ? `<span class="album-sender">${escapeHtml(relayLiveSenderLabel(first))}</span>` : ''}
    <div class="media-album-grid" data-tiles="${shown.length}">
      ${shown.map(({message,index}, tile) => messageMarkup(message, chat, index, true, tile === 3 ? entries.length - 4 : 0)).join('')}
    </div>
    ${relayMediaCardFooter(first, status, entries.reduce((bytes, {message}) => bytes + message.media.size, 0))}
    ${button('forward', 'Forward album', 'forward-album', 'forward-message', entries[0].index)}
  </div>`;
}

function relayVisualMediaButton({media, text}, index, more) {
  const video = media.kind === 'video';
  return `<button type="button" class="chat-media media-open" data-action="open-chat-media" data-value="${index}"
    data-media-key="${escapeHtml(media.key)}" data-media-kind="${media.kind}"
    data-media-type="${escapeHtml(media.mimeType || '')}" data-media-filename="${escapeHtml(text)}"
    aria-label="${more ? `View album, ${more} more items` : video ? 'Play video' : 'View photo'}" aria-haspopup="dialog">
    <span class="chat-media-preview" aria-busy="true">Loading…</span>
    ${video && !more ? `<span class="media-play">${icon('play')}</span>` : ''}
    ${more ? `<span class="media-more" aria-hidden="true">+${more}</span>` : ''}
  </button>`;
}

function relaySizeMediaPreview(button, control) {
  const width = control.naturalWidth || control.videoWidth;
  const height = control.naturalHeight || control.videoHeight;
  if (!width || !height || button.closest('.media-album-grid')) return;
  const scroll = button.closest('.message-scroll');
  const atEnd = scroll && scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight < 24;
  button.style.setProperty('--media-ratio', Math.min(1.95, Math.max(.7, width / height)));
  if (atEnd) scroll.scrollTop = scroll.scrollHeight;
}

function relayAlbumMessages(chat, index) {
  const messages = state.chats[chat]?.messages;
  const message = messages?.[index];
  if (!message || chatIsLocked(chat) || !relayIsVisualMedia(message.media) || !message.media.key) return [];
  const album = relayMediaAlbumKey(message);
  if (!album) return [message];
  return messages.filter(item => relayMediaAlbumKey(item) === album)
    .sort((a, b) => a.media.album.position - b.media.album.position);
}

let relayMediaViewer;
let relayViewerUrl;

function relayReleaseViewerMedia() {
  dialog.querySelector('.media-viewer-stage video')?.pause();
  if (relayViewerUrl) URL.revokeObjectURL(relayViewerUrl);
  relayViewerUrl = null;
}

function relayShowMediaViewer(viewer, position) {
  const {chat, messages} = viewer;
  const message = messages[position];
  if (!message || chat !== state.chat || chatIsLocked(chat) || !state.chats[chat]?.messages.includes(message)) return;
  const {media, text} = message;
  if (!media.key.startsWith(viewer.account + '/')) return;
  const isVideo = media.kind === 'video';
  viewer.position = position;
  relayReleaseViewerMedia();
  showDialog(messages.length > 1 ? `${position + 1} of ${messages.length}` : isVideo ? 'Video' : 'Photo',
    `<div class="media-viewer-stage" role="status">Loading…</div>
    <div class="media-viewer-actions">
      ${messages.length > 1 ? `<button type="button" class="text-button" data-action="step-media-viewer" data-value="-1" ${position === 0 ? 'disabled' : ''}>Previous</button>` : ''}
      <span class="media-viewer-save">${relayMediaSizeLabel(media.size)}</span>
      ${messages.length > 1 ? `<button type="button" class="text-button" data-action="step-media-viewer" data-value="1" ${position + 1 === messages.length ? 'disabled' : ''}>Next</button>` : ''}
    </div>`);
  const stage = dialog.querySelector('.media-viewer-stage');
  relayReadChatMedia(media.key, media.mimeType).then(file => {
    if (!stage.isConnected || !dialog.open || viewer.account !== relayActiveAccount()?.id) return;
    if (!file || chatIsLocked(chat) || !state.chats[chat]?.messages.includes(message)) throw Error();
    const control = document.createElement(isVideo ? 'video' : 'img');
    if (isVideo) {
      control.controls = true;
      control.playsInline = true;
      control.setAttribute('aria-label', 'Video');
    } else control.alt = 'Photo';
    control.addEventListener('error', () => { stage.textContent = 'Preview unavailable'; }, {once:true});
    relayViewerUrl = URL.createObjectURL(file);
    control.src = relayViewerUrl;
    stage.removeAttribute('role');
    stage.replaceChildren(control);
    if (isVideo) control.play().catch(() => {});
    const save = document.createElement(relayAndroidApp ? 'button' : 'a');
    save.className = 'text-button';
    save.textContent = 'Save a copy';
    if (relayAndroidApp) {
      save.type = 'button';
      save.onclick = () => {
        if (viewer.account === relayActiveAccount()?.id && !chatIsLocked(chat)) {
          relayNativeMediaCommand('export', {key: media.key, name: text});
        }
      };
    } else {
      save.href = relayViewerUrl;
      save.download = text;
    }
    dialog.querySelector('.media-viewer-save').append(save);
    relayMarkVisibleMessages([message]);
  }).catch(() => {
    if (stage.isConnected) stage.textContent = 'Preview unavailable';
  });
}

Object.assign(actions, {
  'open-chat-media': index => {
    const account = relayActiveAccount()?.id;
    const chat = state.chat;
    const messages = relayAlbumMessages(chat, Number(index));
    if (!account || !messages.length) return;
    relayMediaViewer = {account, chat, messages};
    relayShowMediaViewer(relayMediaViewer, messages.indexOf(state.chats[chat].messages[index]));
  },
  'step-media-viewer': shift => {
    const viewer = relayMediaViewer;
    if (viewer && dialog.querySelector('.media-viewer-stage')) relayShowMediaViewer(viewer, viewer.position + Number(shift));
  },
  'forward-album': index => {
    const messages = relayAlbumMessages(state.chat, Number(index));
    if (messages.length) chooseShareTargets(messages, state.chat, true);
  }
});

dialog.addEventListener('close', () => {
  if (dialog.open) return;
  relayMediaViewer = null;
  relayReleaseViewerMedia();
});

function relayYouTubeId(url) {
  const path = url.pathname.split('/');
  const id = url.hostname === 'youtu.be' && path.length === 2 ? path[1] :
    ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com'].includes(url.hostname) ?
      (url.pathname === '/watch' ? url.searchParams.get('v') :
        path.length === 3 && ['shorts', 'live', 'embed'].includes(path[1]) ? path[2] : '') : '';
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : '';
}

function relayVideoLink(url) {
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port) return null;
  const youtubeId = relayYouTubeId(url);
  if (youtubeId) return {source:'YouTube', label:'YouTube video', youtubeId};
  const host = url.hostname.replace(/^(www|m)\./, '');
  const path = url.pathname;
  if (host === 'instagram.com' && /^\/(reel|reels|tv)\/[A-Za-z0-9_-]+\/?$/.test(path)) {
    return {source:'Instagram', label:'Instagram video'};
  }
  const facebookVideo = /^\/(?:reel|share\/r)\/[A-Za-z0-9_-]+\/?$/.test(path) ||
    /\/videos\/[0-9]+\/?$/.test(path) || (path === '/watch' || path === '/watch/') && /^\d+$/.test(url.searchParams.get('v') || '');
  if ((host === 'facebook.com' && facebookVideo) || (host === 'fb.watch' && /^\/[A-Za-z0-9_-]+\/?$/.test(path))) {
    return {source:'Facebook', label:'Facebook video'};
  }
  return null;
}

function relayIsVideoLinkMessage(text) {
  if (!/^https?:\/\/[^\s]+$/i.test(text)) return '';
  try { return Boolean(relayVideoLink(new URL(text))); } catch { return false; }
}

function relayVideoLinkCard(url) {
  const video = relayVideoLink(url);
  if (!video) return '';
  const {youtubeId, source, label} = video;
  const target = relayAndroidApp ? '' : ' target="_blank"';
  return `<a class="media-link-card" href="${escapeHtml(url.href)}" rel="noopener noreferrer"${target}${youtubeId ? ` data-youtube-id="${youtubeId}"` : ''}>
    <span class="media-link-poster">
      ${youtubeId ? `<img src="https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}
      <span class="media-play">${icon('play')}</span>
    </span>
    <span class="media-link-caption"><strong>${label}</strong><small>${source}</small></span>
  </a>`;
}

const relayYouTubeTitles = new Map();
let relayYouTubeObserver;
function relayLoadYouTubeTitles(container) {
  relayYouTubeObserver?.disconnect();
  const links = container.querySelectorAll('[data-youtube-id]');
  const scroll = container.querySelector('.message-scroll');
  if (!scroll || !links.length || !window.IntersectionObserver) return;
  relayYouTubeObserver = new IntersectionObserver((entries, observer) => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      const id = target.dataset.youtubeId;
      if (!/^[A-Za-z0-9_-]{11}$/.test(id)) continue;
      if (!relayYouTubeTitles.has(id)) {
        if (relayYouTubeTitles.size >= 64) relayYouTubeTitles.delete(relayYouTubeTitles.keys().next().value);
        const url = new URL('https://www.youtube.com/oembed');
        url.searchParams.set('url', 'https://www.youtube.com/watch?v=' + id);
        url.searchParams.set('format', 'json');
        const title = fetch(url, {credentials:'omit', referrerPolicy:'no-referrer', redirect:'error', signal:AbortSignal.timeout?.(6000)})
          .then(response => response.ok ? response.json() : null)
          .then(data => typeof data?.title === 'string' ? data.title.trim().slice(0, 180) : '')
          .catch(() => '');
        relayYouTubeTitles.set(id, title);
      }
      relayYouTubeTitles.get(id).then(title => {
        if (title && target.isConnected) target.querySelector('strong').textContent = title;
      });
    }
  }, {root:scroll});
  for (const link of links) relayYouTubeObserver.observe(link);
}
