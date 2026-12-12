'use strict';

// Signalling uses the same pairwise authenticated channel as live receipts.
// Calls are foreground-only. Invitations never cause a microphone/camera prompt.
let currentCall;
function callRoute(key) {
  const connection = relayLiveConnection;
  const chat = state.chats[key];
  if (!relayIsLiveConnection(connection) || !chat?.liveTopic || chat.liveMembers.length !== 1 ||
      people[key]?.group || state.blocked.includes(key) || chatIsLocked(key)) return;
  const peer = chat.liveMembers[0];
  const route = connection.channels.get(key)?.get(peer)?.outbound;
  if (route?.status === 'SUBSCRIBED') return {connection, key, peer, route};
}

function signalCall(call, action, sdp) {
  const {connection, key, route, peer, id, video} = call;
  return relaySendPhonePacket(connection, key, route, peer, 'call-signal', {id, action, video, sdp, at:Date.now()});
}

function endDirectCall(note, notify = true) {
  const call = currentCall;
  if (!call) return;
  currentCall = null;
  clearTimeout(call.timeout);
  call.stream?.getTracks().forEach(track => track.stop());
  call.pc?.close();
  if (notify) signalCall(call, 'end').catch(() => {});
  if (dialog.querySelector('.direct-call')) {
    dialog.querySelectorAll('video').forEach(v => v.srcObject = null);
    dialog.close();
  }
  if (!relayIsLiveConnection(call.connection)) return;
  const duration = call.started ? Math.ceil((Date.now() - call.started) / 1000) : 0;
  state.calls.unshift({person:call.key, video:call.video, kind:call.outgoing ? 'outgoing' : call.started ? 'incoming' : 'missed',
    time:new Date().toLocaleString(undefined, {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}),
    duration:duration ? Math.floor(duration / 60) + ':' + String(duration % 60).padStart(2,'0') : ''});
  state.call = 0;
  saveDemo();
  if (state.tab === 'calls') render();
  if (note) announce(note);
}

function showDirectCall(call) {
  currentCall = call;
  call.timeout = setTimeout(() => { if (currentCall === call) endDirectCall('Call timed out'); }, 45000);
  showDialog(call.video ? 'Video call' : 'Voice call', `<div class="direct-call dial-card">
    ${avatar(call.key)}<strong>${escapeHtml(people[call.key].name)}</strong>
    <p role="status">${call.outgoing ? 'Connecting…' : 'Incoming call'}</p>
    <div class="call-streams"><video playsinline autoplay hidden></video><video playsinline autoplay muted hidden></video></div>
    <div class="dialog-actions">${call.outgoing ? '' : '<button class="primary-button" data-action="accept-direct">Answer</button>'}
    <button class="primary-button danger" data-action="end-direct">${call.outgoing ? 'End call' : 'Decline'}</button></div>
  </div>`);
  call.view = dialog.querySelector('.direct-call');
}

async function negotiateCall(call) {
  if (!call || currentCall !== call || call.connecting) return;
  call.connecting = true;
  const view = call.view;
  view.querySelector('[data-action="accept-direct"]')?.remove();
  view.querySelector('[data-action="end-direct"]').textContent = 'End call';
  const status = view.querySelector('[role=status]');
  status.textContent = 'Connecting…';
  try {
    const stream = await navigator.mediaDevices.getUserMedia({audio:true, video:call.video ? {facingMode:'user'} : false});
    if (call !== currentCall) { stream.getTracks().forEach(track => track.stop()); return; }
    call.stream = stream;
    const [remote, local] = view.querySelectorAll('video');
    if (call.video) { local.hidden = false; local.srcObject = stream; }
    const pc = call.pc = new RTCPeerConnection();
    pc.ontrack = event => {
      if (call !== currentCall) return;
      remote.srcObject = event.streams[0];
      remote.hidden = !call.video;
      remote.play().catch(() => {
        if (currentCall === call && !view.querySelector('[data-action="play-direct"]')) {
          view.insertAdjacentHTML('beforeend','<button class="primary-button" data-action="play-direct">Play call audio</button>');
        }
      });
    };
    pc.onconnectionstatechange = () => {
      if (currentCall !== call) return;
      if (pc.connectionState === 'connected') {
        clearTimeout(call.timeout);
        call.started ||= Date.now();
        status.textContent = 'Connected';
      } else if (pc.connectionState === 'failed') endDirectCall('Could not connect on this network');
      else if (pc.connectionState === 'disconnected') status.textContent = 'Reconnecting…';
    };
    for (const track of stream.getTracks()) pc.addTrack(track, stream);
    if (!call.outgoing) await pc.setRemoteDescription({type:'offer', sdp:call.offer});
    await pc.setLocalDescription(call.outgoing ? await pc.createOffer() : await pc.createAnswer());
    // A single authenticated description contains the gathered ICE candidates.
    if (pc.iceGatheringState !== 'complete') await new Promise(resolve => {
      const timer = setTimeout(resolve, 3500);
      pc.onicegatheringstatechange = () => {
        if (pc.iceGatheringState === 'complete') { clearTimeout(timer); resolve(); }
      };
    });
    if (call !== currentCall) return;
    if (call.outgoing) status.textContent = 'Calling…';
    await signalCall(call, call.outgoing ? 'offer' : 'answer', pc.localDescription.sdp);
  } catch (error) {
    if (currentCall === call) endDirectCall(error.name === 'NotAllowedError' ? 'Allow microphone and camera access to call' : 'Could not start this call');
  }
}

async function receiveCallSignal(key, peer, body) {
  const route = callRoute(key);
  if (route?.peer !== peer || !Number.isFinite(body.at) || Math.abs(Date.now()-body.at)>60000) return;
  const call = currentCall;
  if (body.action === 'end' && call?.id === body.id && call.key === key) return endDirectCall('Call ended', false);
  if (typeof body.sdp !== 'string' || body.sdp.length > 13500 || typeof body.video !== 'boolean') return;
  if (body.action === 'offer') {
    if (call || dialog.open || document.hidden || !state.preferences['Call alerts']) return;
    showDirectCall({...route, id:body.id, video:body.video, outgoing:false, offer:body.sdp});
  } else if (body.action === 'answer' && call?.outgoing && call.key === key && call.id === body.id &&
      call.pc?.signalingState === 'have-local-offer') {
    try { await call.pc.setRemoteDescription({type:'answer', sdp:body.sdp}); }
    catch { if (currentCall === call) endDirectCall('Could not connect'); }
  }
}

function startDirectCall(key, video) {
  const route = callRoute(key);
  if (!route || currentCall) return announce('Open an available, unlocked direct chat to call');
  const call = {...route, id:crypto.randomUUID(), outgoing:true, video};
  showDirectCall(call);
  negotiateCall(call);
}
actions['accept-direct'] = () => negotiateCall(currentCall);
actions['end-direct'] = () => endDirectCall('Call ended');
actions['play-direct'] = () => currentCall?.view.querySelector('video').play().then(() =>
  currentCall?.view.querySelector('[data-action="play-direct"]')?.remove()).catch(()=>announce('Unable to play call audio'));
dialog.addEventListener('close', () => { if (!dialog.open && currentCall) endDirectCall(); });
window.addEventListener('pagehide', () => endDirectCall());
