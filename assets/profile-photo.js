'use strict';

const profilePhotoSize = 512;
const profilePhotoLimit = 196608;
let ownPhoto;
let photoReadGeneration = 0;
let peerPhotoSession;
const peerPhotos = new Map();
const pendingPeerPhotos = new Set();
let peerPhotoRequests = 0;
let watchingPeerAvatars = false;

function isProfileJpeg(data) {
  return typeof data === 'string' && data.length <= 262144 && /^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(data);
}

function profilePhotoImage(data) {
  return isProfileJpeg(data) ? '<img class="profile-photo-image" src="data:image/jpeg;base64,' + data + '" alt="">' : '';
}

function profilePhotoAvatar() {
  const data = ownPhoto?.session && ownPhoto.session === relaySession ? ownPhoto.data : null;
  const visual = profilePhotoImage(data) ||
    '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="11" r="6" fill="currentColor"/><path d="M4 29v-2a12 12 0 0 1 24 0v2Z" fill="currentColor"/></svg>';
  return '<span class="avatar own-avatar" data-person="you" aria-hidden="true">' + visual + '</span>';
}

function renderOwnProfilePhoto() {
  for (const node of document.querySelectorAll('.own-avatar[data-person="you"]')) node.outerHTML = profilePhotoAvatar();
}

function profilePhotoRequest(operation, photo = null, room = null) {
  return relaySupabaseRequest('/rest/v1/rpc/vartalap_phone_profile_photo', {
    method:'POST', body:{operation, account_key:relayIdentity.secret, photo, room}
  });
}

async function refreshOwnProfilePhoto(session = relaySession) {
  if (!relayPhoneRegistration || !session || !relayIdentity) return;
  const generation = ++photoReadGeneration;
  try {
    const result = await profilePhotoRequest('get');
    if (session !== relaySession || generation !== photoReadGeneration) return;
    const data = result.data;
    if (data !== null && !isProfileJpeg(data)) return;
    ownPhoto = {session, data};
    renderOwnProfilePhoto();
  } catch {
    // Keep the in-memory image while offline or if the service is unavailable.
  }
}
window.addEventListener('online', () => refreshOwnProfilePhoto());

function profilePhotoPeerAvatar(id) {
  const topic = state.chats[id]?.liveTopic;
  if (!relayPhoneRegistration || !relaySession || !topic?.startsWith('direct:')) return '';
  const room = relayCanonicalLiveId(topic.slice(7));
  if (!room || !state.chats[id].liveMembers?.length) return '';
  if (!watchingPeerAvatars) {
    watchingPeerAvatars = true;
    queueMicrotask(watchPeerProfilePhotos);
  }
  const photo = peerPhotoSession === relaySession && !state.blocked.includes(id) ?
    profilePhotoImage(peerPhotos.get(room)?.data) : '';
  return `<span class="avatar peer-avatar" data-photo-room="${room}" aria-hidden="true">${photo || icon('person')}</span>`;
}

const profilePhotoObserver = new IntersectionObserver(entries => {
  for (const {target,isIntersecting} of entries) if (isIntersecting && target.isConnected) {
    pendingPeerPhotos.add(target.dataset.photoRoom);
  }
  loadPeerProfilePhotos();
});

function watchPeerProfilePhotos() {
  watchingPeerAvatars = false;
  profilePhotoObserver.disconnect();
  if (!relayPhoneRegistration || !relaySession) return;
  if (peerPhotoSession !== relaySession) {
    peerPhotoSession = relaySession;
    peerPhotos.clear();
    pendingPeerPhotos.clear();
  }
  for (const avatar of document.querySelectorAll('.peer-avatar[data-photo-room]')) profilePhotoObserver.observe(avatar);
}

function renderPeerProfilePhoto(room) {
  const blocked = state.blocked.includes('live-' + room);
  const html = !blocked && profilePhotoImage(peerPhotos.get(room)?.data);
  for (const avatar of document.querySelectorAll(`.peer-avatar[data-photo-room="${room}"]`)) {
    avatar.innerHTML = html || icon('person');
  }
}

function loadPeerProfilePhotos() {
  const session = relaySession;
  if (!session || session !== peerPhotoSession || !relayIdentity || !navigator.onLine) return;
  for (const room of pendingPeerPhotos) {
    if (peerPhotoRequests >= 4) return;
    pendingPeerPhotos.delete(room);
    if (!relayCanonicalLiveId(room) || state.blocked.includes('live-' + room)) continue;
    const cached = peerPhotos.get(room);
    if (cached?.next > Date.now() || cached?.loading) continue;
    const request = {data:cached?.data,loading:true};
    peerPhotos.set(room,request);
    peerPhotoRequests++;
    profilePhotoRequest('get',null,room).then(({data}) => {
      if (session !== relaySession || peerPhotos.get(room) !== request) return;
      peerPhotos.set(room,{data:isProfileJpeg(data) ? data : null,next:Date.now()+60000});
      renderPeerProfilePhoto(room);
    }).catch(error => {
      if (session !== relaySession || peerPhotos.get(room) !== request) return;
      peerPhotos.set(room,{data:error.status === 403 ? null : cached?.data,next:Date.now()+30000});
      if (error.status === 403) renderPeerProfilePhoto(room);
    }).finally(() => {
      peerPhotoRequests--;
      loadPeerProfilePhotos();
    });
  }
}

function refreshVisiblePeerPhotos() {
  if (!relayPhoneRegistration || !relaySession || document.hidden) return;
  for (const avatar of document.querySelectorAll('.peer-avatar[data-photo-room]')) {
    const bounds = avatar.getBoundingClientRect();
    if (bounds.height && bounds.bottom > 0 && bounds.top < innerHeight) pendingPeerPhotos.add(avatar.dataset.photoRoom);
  }
  loadPeerProfilePhotos();
}

function clearPeerProfilePhoto(id) {
  const room = relayCanonicalLiveId(id.slice(5));
  if (!room) return;
  peerPhotos.delete(room);
  renderPeerProfilePhoto(room);
}

function relayInvalidatePeerProfilePhoto(id) {
  const room = relayCanonicalLiveId(id.slice(5));
  const connection = relayLiveConnection;
  if (!room || state.blocked.includes(id) || !relayIsLiveConnection(connection)) return;
  const changes = connection.photoSignalTimes ||= new Map();
  const now = Date.now();
  if (now - (changes.get(room) || 0) < 1500) return;
  changes.set(room, now);
  const cached = peerPhotos.get(room);
  peerPhotos.set(room, {data:cached?.data,next:0});
  pendingPeerPhotos.add(room);
  loadPeerProfilePhotos();
}

actions['profile-photo-source'] = () => {
  if (!relayPhoneRegistration || !relaySession) return;
  showDialog('Change profile photo', [
    menuItem('Camera','profile-photo-pick','camera','chatCamera'),
    menuItem('Gallery','profile-photo-pick','gallery','sticker')
  ].join(''));
};

actions['profile-photo-pick'] = source => {
  if (!relayPhoneRegistration || !relaySession || !['camera','gallery'].includes(source)) return;
  const session = relaySession;
  const input = document.createElement('input');
  document.querySelector('.profile-photo-file')?.remove();
  input.className = 'profile-photo-file';
  input.type = 'file';
  input.hidden = true;
  input.accept = source === 'camera' ? 'image/jpeg' : 'image/*';
  if (source === 'camera') input.setAttribute('capture','environment');
  input.addEventListener('cancel', () => input.remove(), {once:true});
  input.addEventListener('change', async () => {
    const file = input.files[0];
    input.remove();
    if (!file || relaySession !== session) return;
    try {
      if (file.size > 30 * 1024 * 1024) throw Error('Choose an image under 30 MB.');
      const url = URL.createObjectURL(file);
      try {
        const img = new Image();
        img.src = url;
        await img.decode();
        if (session !== relaySession || state.tab !== 'settings' || state.setting !== 'profile') return;
        const scale = Math.min(1, 2048 / Math.max(img.naturalWidth,img.naturalHeight));
        const original = document.createElement('canvas');
        original.width = Math.max(1, Math.round(img.naturalWidth * scale));
        original.height = Math.max(1, Math.round(img.naturalHeight * scale));
        if (Math.min(original.width, original.height) < 8) throw Error('Choose an image that is at least 8 pixels on each side.');
        original.getContext('2d').drawImage(img,0,0,original.width,original.height);
        openProfilePhotoCrop(original,session);
      } finally { URL.revokeObjectURL(url); }
    } catch (error) {
      if (session === relaySession) announce(error.constructor === Error ? error.message : 'This image could not be opened.');
    } finally {
      if (source === 'camera' && relayAndroidApp) relayNativeMediaCommand('release-capture');
    }
  }, {once:true});
  dialog.close();
  document.body.append(input);
  input.click();
};

function openProfilePhotoCrop(original, session) {
  showDialog('Crop profile photo', `<div class="photo-crop">
    <p id="photo-crop-help">Drag the frame to move it and its corners to resize. With a keyboard, use arrows to move and + or − to resize.</p>
    <canvas class="photo-crop-stage" tabindex="0" role="img" aria-label="Square profile photo crop" aria-describedby="photo-crop-help"></canvas>
    <p class="form-feedback" role="alert"></p>
    <div class="photo-crop-actions">
      <button type="button" class="text-button" data-crop-cancel>Cancel</button>
      <button type="button" class="icon-button plain" data-crop-rotate aria-label="Rotate clockwise" title="Rotate clockwise">
        <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 9a8 8 0 1 0 .25 5M20 4v5h-5"/><path d="M9 9h6v6H9z"/></svg>
      </button>
      <button type="button" class="primary-button" data-crop-done>Done</button>
    </div>
  </div>`);
  const view = dialog.querySelector('.photo-crop');
  const stage = view.querySelector('canvas');
  const done = view.querySelector('[data-crop-done]');
  const cancel = view.querySelector('[data-crop-cancel]');
  const rotate = view.querySelector('[data-crop-rotate]');
  let source = original;
  stage.style.setProperty('--photo-aspect', String(source.width/source.height));
  let side = Math.min(source.width,source.height);
  let centerX = source.width / 2;
  let centerY = source.height / 2;
  let drag;
  let frame;
  let saving = false;
  const clamp = (n,lo,hi) => Math.max(lo,Math.min(hi,n));
  const maxSide = () => Math.min(source.width,source.height);
  function draw() {
    const {width,height} = stage.getBoundingClientRect();
    if (width < 1 || height < 1) return;
    const dpr = Math.min(window.devicePixelRatio || 1,2);
    const w = Math.round(width*dpr);
    const h = Math.round(height*dpr);
    if (stage.width !== w) stage.width = w;
    if (stage.height !== h) stage.height = h;
    const ctx = stage.getContext('2d');
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,width,height);
    centerX = clamp(centerX,side/2,source.width-side/2);
    centerY = clamp(centerY,side/2,source.height-side/2);
    const scale = Math.min(width/source.width,height/source.height);
    const iw = source.width*scale;
    const ih = source.height*scale;
    const ix = (width-iw)/2;
    const iy = (height-ih)/2;
    const x = ix+(centerX-side/2)*scale;
    const y = iy+(centerY-side/2)*scale;
    const size = side*scale;
    frame = {x,y,size,scale,ix,iy};
    ctx.drawImage(source,ix,iy,iw,ih);
    ctx.fillStyle = 'rgba(5,22,24,.64)';
    ctx.fillRect(ix,iy,iw,y-iy);
    ctx.fillRect(ix,y,x-ix,size);
    ctx.fillRect(x+size,y,ix+iw-x-size,size);
    ctx.fillRect(ix,y+size,iw,iy+ih-y-size);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x,y,size,size);
    ctx.strokeStyle = 'rgba(255,255,255,.65)';
    ctx.beginPath();
    for (const fraction of [1/3,2/3]) {
      ctx.moveTo(x+size*fraction,y); ctx.lineTo(x+size*fraction,y+size);
      ctx.moveTo(x,y+size*fraction); ctx.lineTo(x+size,y+size*fraction);
    }
    ctx.stroke();
    ctx.strokeStyle = '#a6f2db';
    ctx.lineWidth = 3;
    const handle = Math.min(13,size/3);
    for (const sx of [0,1]) for (const sy of [0,1]) {
      const hx = x+sx*size;
      const hy = y+sy*size;
      ctx.beginPath();
      ctx.moveTo(hx+(sx?-handle:handle),hy);
      ctx.lineTo(hx,hy); ctx.lineTo(hx,hy+(sy?-handle:handle));
      ctx.stroke();
    }
  }
  const observer = new ResizeObserver(draw);
  observer.observe(stage);
  const point = event => {
    const bounds = stage.getBoundingClientRect();
    return {x:event.clientX-bounds.left,y:event.clientY-bounds.top};
  };
  stage.addEventListener('pointerdown', event => {
    if (saving || !frame || drag || (event.pointerType === 'mouse' && event.button !== 0)) return;
    const {x,y} = point(event);
    const {x:left,y:top,size,scale,ix,iy} = frame;
    const edge = Math.min(23, size/3);
    const sx = Math.abs(x-left) < edge ? -1 : Math.abs(x-left-size) < edge ? 1 : 0;
    const sy = Math.abs(y-top) < edge ? -1 : Math.abs(y-top-size) < edge ? 1 : 0;
    if (!(sx && sy) && (x < left || x > left+size || y < top || y > top+size)) return;
    drag = {pointer:event.pointerId,x,y,centerX,centerY,scale,sx,sy,
      ax:((sx < 0 ? left+size : left)-ix)/scale,
      ay:((sy < 0 ? top+size : top)-iy)/scale,side};
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointermove', event => {
    if (saving || drag?.pointer !== event.pointerId) return;
    const {x,y} = point(event);
    const dx = (x-drag.x)/drag.scale;
    const dy = (y-drag.y)/drag.scale;
    if (drag.sx && drag.sy) {
      const cap = Math.min(drag.sx > 0 ? source.width-drag.ax : drag.ax,
        drag.sy > 0 ? source.height-drag.ay : drag.ay);
      side = clamp(drag.side+(dx*drag.sx+dy*drag.sy)/2,maxSide()/5,Math.max(maxSide()/5,cap));
      centerX = drag.ax+drag.sx*side/2;
      centerY = drag.ay+drag.sy*side/2;
    } else {
      centerX = drag.centerX+dx;
      centerY = drag.centerY+dy;
    }
    draw();
  });
  stage.addEventListener('lostpointercapture', () => { drag = null; });
  stage.addEventListener('keydown', event => {
    if (saving) return;
    if (['+','=','-'].includes(event.key)) {
      event.preventDefault();
      side = clamp(side * (event.key === '-' ? 1.15 : 1/1.15),maxSide()/5,maxSide());
      draw();
      return;
    }
    const moves = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    const increment = side * (event.shiftKey ? .1 : .02);
    centerX += move[0] * increment;
    centerY += move[1] * increment;
    draw();
  });
  rotate.onclick = () => {
    drag = null;
    const turned = document.createElement('canvas');
    turned.width = source.height;
    turned.height = source.width;
    const ctx = turned.getContext('2d');
    ctx.translate(turned.width,0);
    ctx.rotate(Math.PI/2);
    ctx.drawImage(source,0,0);
    [centerX,centerY] = [source.height-centerY,centerX];
    source = turned;
    stage.style.setProperty('--photo-aspect', String(source.width/source.height));
    draw();
  };
  cancel.onclick = () => { if (!saving) dialog.close(); };
  const preventCancel = event => { if (saving) event.preventDefault(); };
  dialog.addEventListener('cancel', preventCancel);
  const disconnect = () => {
    if (view.isConnected && dialog.open) return;
    observer.disconnect();
    dialog.removeEventListener('cancel',preventCancel);
    dialog.removeEventListener('close',disconnect);
  };
  dialog.addEventListener('close',disconnect);
  // The dialog backdrop and header also close the modal, so lock them while saving.
  done.onclick = async () => {
    if (saving || session !== relaySession) return;
    saving = true;
    dialog.dataset.profilePhotoSaving = 'true';
    const close = dialog.querySelector('[data-action=close-dialog]');
    for (const control of [done,cancel,rotate,close]) if (control) control.disabled = true;
    const feedback = view.querySelector('.form-feedback');
    feedback.textContent = '';
    try {
      const output = document.createElement('canvas');
      output.width = output.height = profilePhotoSize;
      const ctx = output.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0,0,profilePhotoSize,profilePhotoSize);
      ctx.drawImage(source,centerX-side/2,centerY-side/2,side,side,0,0,profilePhotoSize,profilePhotoSize);
      let photo = '';
      for (const quality of [.86,.74,.62,.5]) {
        photo = output.toDataURL('image/jpeg',quality).split(',')[1] || '';
        if (photo && Math.ceil(photo.length*3/4) <= profilePhotoLimit) break;
      }
      if (!photo || Math.ceil(photo.length*3/4) > profilePhotoLimit) throw Error('This crop is too large. Try a smaller frame.');
      photoReadGeneration++;
      const result = await profilePhotoRequest('put',photo);
      if (session !== relaySession) return;
      if (result.saved !== true) throw Error();
      photoReadGeneration++;
      ownPhoto = {session,data:photo};
      renderOwnProfilePhoto();
      for (const [key, chat] of Object.entries(state.chats)) {
        if (chat.liveTopic?.startsWith('direct:')) relaySendChatActivity(relayLiveConnection,key,'photo',true);
      }
      if (view.isConnected && dialog.open) dialog.close();
      announce('Profile photo saved');
    } catch (error) {
      if (view.isConnected) feedback.textContent = error.status === 404 ? 'Profile photo storage is unavailable in this build.' :
        error.message?.startsWith('This crop') ? error.message : 'Could not save the photo. Check your connection and try again.';
    } finally {
      saving = false;
      delete dialog.dataset.profilePhotoSaving;
      for (const control of [done,cancel,rotate,close]) if (control) control.disabled = false;
    }
  };
  draw();
  stage.focus({preventScroll:true});
}
