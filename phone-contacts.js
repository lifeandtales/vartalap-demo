'use strict';

const relayContactRequests = new Map();

if (relayAndroidApp && window.RelayContacts) {
  window.RelayContacts.onmessage = ({data}) => {
    try {
      const response = JSON.parse(data);
      relayContactRequests.get(response.id)?.(response);
    } catch {
      // Only responses with the native request ID can complete a lookup.
    }
  };
}

function relayReadPhoneContacts(numbers) {
  if (!window.RelayContacts) return Promise.resolve({status: 'unavailable'});
  const id = relayId();
  return new Promise(resolve => {
    const complete = response => {
      clearTimeout(timeout);
      relayContactRequests.delete(id);
      resolve(response);
    };
    const timeout = setTimeout(() => complete({status: 'error'}), 120000);
    relayContactRequests.set(id, complete);
    try {
      window.RelayContacts.postMessage(JSON.stringify({id, numbers}));
    } catch {
      complete({status: 'error'});
    }
  });
}

async function relayShowPhoneContacts() {
  const account = relayActiveAccount();
  if (!account) return;
  const session = relaySession;
  const candidates = new Map(Object.entries(state.connectedPeople)
    .filter(([id, person]) => state.chats[id]?.liveTopic && !person.group && person.phone)
    .map(([id, person]) => [person.phone, id]));
  const list = dialog.querySelector('#phone-contact-list');
  list.innerHTML = '<p class="setting-description" role="status">Checking phone contacts…</p>';
  const response = await relayReadPhoneContacts([...candidates.keys()]);
  if (!dialog.open || !list.isConnected || relaySession !== session) return;
  if (response.status !== 'ok' || !Array.isArray(response.matches)) {
    const descriptions = {
      denied: 'Allow Contacts access in Android settings, then reopen this list.',
      unavailable: 'Contacts access is unavailable. Update Android System WebView and try again.',
      error: 'Contacts could not be loaded. Reopen this list to try again.'
    };
    list.querySelector('[role="status"]').textContent = descriptions[response.status] || descriptions.error;
    return;
  }
  const contacts = {};
  for (const match of response.matches) {
    const id = candidates.get(match?.number);
    if (!id || typeof match.name !== 'string' || !match.name.trim() || contacts[id]) continue;
    contacts[id] = {...state.connectedPeople[id], savedName: match.name, name: match.name, phone: match.number, phoneContact: true, color: '#e8eaff'};
  }
  const ids = Object.keys(contacts).sort((left, right) => contacts[left].name.localeCompare(contacts[right].name));
  const connectedPeople = {...state.connectedPeople, ...contacts};
  const changed = ids.length !== state.phoneContacts.length || ids.some((id, index) =>
    id !== state.phoneContacts[index] || state.connectedPeople[id]?.name !== contacts[id].name ||
    state.connectedPeople[id]?.phone !== contacts[id].phone);
  if (changed && !relayStorage.saveData(account.id, {...relayStorage.data(account.id), connectedPeople, phoneContacts: ids}, true)) {
    list.querySelector('[role="status"]').textContent = 'Matched contacts could not be saved on this device.';
    return;
  }
  state.connectedPeople = connectedPeople;
  state.phoneContacts = ids;
  Object.assign(people, contacts);
  if (!ids.length) {
    list.querySelector('[role="status"]').textContent = 'Search by number to start a chat. Saved contacts with existing chats appear here.';
  } else {
    list.innerHTML = `<p class="phone-contact-count" role="status">${ids.length} matching ${ids.length === 1 ? 'contact' : 'contacts'}</p>` +
      ids.map(id => row({visual: avatar(id), title: people[id].name, subtitle: escapeHtml(people[id].phone), action: 'pick-chat', value: id})).join('');
  }
}
