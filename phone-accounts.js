'use strict';

// Keep credentials separate from chat snapshots and legacy local profiles.
// The IndexedDB transaction selects one key even when two tabs start together.
async function relayPhoneIdentity(create = false) {
  let candidate;
  if (create) {
    const keys = await crypto.subtle.generateKey({name: 'ECDH', namedCurve: 'P-256'}, false, ['deriveKey']);
    const raw = new Uint8Array(await crypto.subtle.exportKey('raw', keys.publicKey));
    const publicKey = Array.from(raw, byte => byte.toString(16).padStart(2, '0')).join('');
    candidate = {secret: relayId() + relayId(), privateKey: keys.privateKey, publicKey};
  }
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('vartalap-registration-v1', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('keys');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('keys', create ? 'readwrite' : 'readonly');
      const store = tx.objectStore('keys');
      const request = store.get('identity');
      request.onsuccess = () => {
        if (!request.result && candidate) store.add(candidate, 'identity');
      };
      tx.oncomplete = () => resolve(request.result || candidate);
      tx.onabort = () => reject(tx.error);
      db.close();
    };
  });
}

let relayIdentity;

function relayPhoneRequest(operation, args = {}) {
  return relaySupabaseRequest('/rest/v1/rpc/vartalap_phone_request', {
    method: 'POST', body: {operation, account_key: relayIdentity.secret, args}
  });
}

async function relayConnectNumber(registration) {
  const button = onboarding.querySelector('button[type=submit]');
  if (button) button.disabled = true;
  try {
    relayIdentity = await relayPhoneIdentity(Boolean(registration));
    if (!relayIdentity) return relayWelcome();
    const profile = registration
      ? await relayPhoneRequest('register', {...registration, public_key: relayIdentity.publicKey})
      : await relayPhoneRequest('profile');
    if (profile.public_key !== relayIdentity.publicKey || !relaySupabaseAccountId(profile) ||
        !/^\+[1-9]\d{10,12}$/.test(profile.number)) throw Error('Invalid account');
    const session = await relayStorage.update(directory => {
      const id = relaySupabaseAccountId(profile);
      const account = directory.accounts[id] ||= {id, devices: {}, knownClients: []};
      account.number = profile.number;
      account.username = profile.username;
      // A shared local identifier keeps reloads and same-origin tabs consistent.
      account.devices[id] = {label: relayLinkedLabel(), signedIn: Date.now()};
      return {accountId: id, deviceId: id};
    });
    relayStartSession(session);
  } catch (error) {
    if (error.code === '23505') return relayWelcome('This number is already registered. Open the original device or browser.');
    if (error.code === '42501' && !registration) return relayWelcome();
    if (!relayIdentity) return relayWelcome('Enable storage in this browser to keep your account key.');
    relayShowOnboarding({
      eyebrow: 'ACCOUNT CONNECTION', title: 'Could not reach your account',
      description: 'Check your internet connection and try again.',
      content: '<button id="retry-account" class="primary-button" type="button">Try again</button>'
    });
    onboarding.querySelector('#retry-account').onclick = () => relayRun(() => relayConnectNumber(registration));
  } finally {
    if (button) button.disabled = false;
  }
}

function relayPhoneRoom(connection, room) {
  const group = Boolean(room.name);
  const peer = room.peers[0];
  if (!peer || !/^vphone:[0-9a-f]{64}$/.test(room.route)) throw Error('Invalid chat route');
  const me = relayLiveAccountUuid(connection.session.accountId);
  const topic = (group ? 'group:' : 'direct:') + room.id;
  const key = 'live-' + room.id;
  const previous = state.connectedPeople[key];
  const label = previous?.savedName || peer.number;
  const result = relayRegisterLiveChat({...room, topic}, group, [me, ...room.peers.map(user => user.id)], label);
  if (!result) throw Error('Invalid room');
  if (!group) Object.assign(people[key], {phone: peer.number, savedName: previous?.savedName, phoneContact: true});
  if (!connection.channels.has(key)) relaySubscribePhoneRoom(connection, key, room);
  return result;
}

async function relayRoomKey(peerKey) {
  const raw = Uint8Array.from(peerKey.match(/../g), byte => parseInt(byte, 16));
  const key = await crypto.subtle.importKey('raw', raw, {name: 'ECDH', namedCurve: 'P-256'}, false, []);
  return crypto.subtle.deriveKey({name: 'ECDH', public: key}, relayIdentity.privateKey,
    {name: 'AES-GCM', length: 256}, false, ['encrypt', 'decrypt']);
}

function relayPacketParams(route, sender, recipient, event, iv) {
  const additionalData = new TextEncoder().encode(JSON.stringify([route, sender, recipient, event]));
  return {name: 'AES-GCM', iv, additionalData};
}

function relaySubscribePhoneRoom(connection, key, room) {
  const me = relayLiveAccountUuid(connection.session.accountId);
  const channel = connection.client.channel(room.route, {config: {private: true, broadcast: {ack: true, self: false}}});
  const peers = new Map();
  for (const peer of room.peers) {
    const outbound = {channel, status: 'CONNECTING', route: room.route,
      key: relayRoomKey(peer.public_key).catch(() => null)};
    peers.set(peer.id, {outbound});
  }
  connection.channels.set(key, peers);
  channel.on('broadcast', {event: 'packet'}, async ({payload}) => {
    if (payload?.to !== me || !peers.has(payload.from) || !['chat-text', 'chat-receipt'].includes(payload.kind) ||
        typeof payload.data !== 'string' || payload.data.length > 20000 || typeof payload.iv !== 'string' || payload.iv.length !== 16) return;
    try {
      const decode = value => Uint8Array.from(atob(value), char => char.charCodeAt(0));
      const params = relayPacketParams(room.route, payload.from, me, payload.kind, decode(payload.iv));
      const secret = await peers.get(payload.from).outbound.key;
      const plaintext = await crypto.subtle.decrypt(params, secret, decode(payload.data));
      relayAcceptLiveEvent(connection, key, payload.from, payload.kind, JSON.parse(new TextDecoder().decode(plaintext)));
    } catch {
      // Ignore malformed packets or packets from a different room or peer.
    }
  });
  channel.subscribe(status => {
    if (!relayIsLiveConnection(connection)) return;
    for (const pair of peers.values()) pair.outbound.status = status;
    relayUpdateLiveStatus();
    if (status === 'SUBSCRIBED') relayFlushLiveQueue(connection);
  });
}

async function relaySendPhonePacket(connection, route, to, kind, body) {
  const from = relayLiveAccountUuid(connection.session.accountId);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const params = relayPacketParams(route.route, from, to, kind, iv);
  const bytes = new TextEncoder().encode(JSON.stringify(body));
  const sealed = await crypto.subtle.encrypt(params, await route.key, bytes);
  if (!relayIsLiveConnection(connection) || route.status !== 'SUBSCRIBED') return;
  const encode = data => btoa(String.fromCharCode(...new Uint8Array(data)));
  await route.channel.send({type: 'broadcast', event: 'packet', payload: {
    from, to, kind, iv: encode(iv), data: encode(sealed)
  }});
}

async function relaySyncPhoneRooms(connection) {
  const {rooms} = await relayPhoneRequest('sync');
  if (!relayIsLiveConnection(connection)) return;
  let changed = false;
  for (const room of rooms) {
    const result = relayPhoneRoom(connection, room);
    if (result.updated) changed = true;
  }
  connection.ready = true;
  if (changed) {
    saveDemo();
    if (sidebar.dataset.tab === 'chats') renderSidebar();
  }
  relayUpdateLiveStatus();
  relayFlushLiveQueue(connection);
}

function relayPhoneChatForm(group) {
  const fields = group
    ? '<label class="field-label">Group name<input class="text-field" name="name" maxlength="80" required></label><label class="field-label">Member phone numbers<textarea class="text-field" name="numbers" rows="3" required placeholder="One number per line"></textarea></label>'
    : '<label class="field-label">Phone number<input class="text-field" type="tel" name="numbers" placeholder="10 digits or full international number" required></label>';
  showDialog(group ? 'New group' : 'New chat', `<form class="auth-form" id="phone-room-form">
    ${fields}<p class="form-feedback" role="alert"></p>
    <button class="primary-button" type="submit">${group ? 'Create group' : 'Open chat'}</button>
    </form>${group ? '' : '<button type="button" class="text-button" data-action="new-group">New group</button><div id="phone-contact-list"></div>'}`);
  if (relayAndroidApp && !group) relayShowPhoneContacts();
}

formActions['phone-room-form'] = form => {
  const fields = new FormData(form);
  const numbers = fields.get('numbers').split(/[\n,]+/).filter(value => value.trim()).map(relaySearchPhoneNumber);
  return relayOpenPhoneRoom(numbers, fields.get('name'), form);
};

async function relayOpenPhoneRoom(numbers, name = null, form = null) {
  const connection = relayLiveConnection;
  const feedback = message => {
    if (form?.isConnected) form.querySelector('.form-feedback').textContent = message;
    else if (!form) announce(message);
  };
  if (!numbers.length || numbers.some(number => !number || number === relayActiveAccount()?.number))
    return feedback('Enter another person’s 10-digit number.');
  if (name !== null && !name.trim()) return feedback('Enter a group name.');
  if (!relayIsLiveConnection(connection) || !connection.client) return feedback('Chat is connecting. Try again shortly.');
  const button = form?.querySelector('button[type=submit]');
  if (button) button.disabled = true;
  const search = state.search;
  try {
    const result = await relayPhoneRequest(name === null ? 'direct' : 'group', {numbers, name});
    if (!relayIsLiveConnection(connection) || (form ? !form.isConnected || !dialog.open : state.search !== search)) return;
    if (result.error === 'not_registered') return feedback('Number not registered on वार्तालाप.');
    if (result.error === 'slow_down') return feedback('Too many searches. Try again in a minute.');
    const {key} = relayPhoneRoom(connection, result.rooms[0]);
    connection.ready = true;
    saveDemo();
    actions['pick-chat'](key);
  } catch {
    feedback('Could not open this chat. Check the number and your connection.');
  } finally {
    if (button) button.disabled = false;
  }
}
