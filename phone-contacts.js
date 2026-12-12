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

function relayReadPhoneContacts(numbers, discover = false) {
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
      window.RelayContacts.postMessage(JSON.stringify({id, numbers, discover}));
    } catch {
      complete({status: 'error'});
    }
  });
}

async function relayShowPhoneContacts() {
  const account = relayActiveAccount();
  const list = dialog.querySelector('#phone-contact-list');
  if (!account || !list) return;
  const session = relaySession;
  const active = () => dialog.open && list.isConnected && relaySession === session;
  list.innerHTML = '<p class="setting-description" role="status">Checking phone contacts…</p>';
  const response = await relayReadPhoneContacts([], true);
  if (!active()) return;
  if (response.status !== 'ok' || !Array.isArray(response.matches)) {
    const descriptions = {
      denied: 'Allow Contacts access in Android settings, then reopen this list.',
      unavailable: 'Update the Android app and System WebView to find contacts.',
      error: 'Contacts could not be loaded. Reopen this list to try again.'
    };
    list.textContent = descriptions[response.status] || descriptions.error;
    return;
  }

  const names = new Map();
  for (const match of response.matches) {
    if (typeof match?.name === 'string' && match.name.trim() &&
        /^\+[1-9]\d{10,12}$/.test(match.number) && match.number !== account.number) {
      names.set(match.number, match.name);
    }
  }
  const registered = new Set();
  const known = new Map();
  for (const [id, person] of Object.entries(state.connectedPeople)) {
    if (person.group || !person.phone || !state.chats[id]?.liveTopic) continue;
    known.set(person.phone, id);
    const name = names.get(person.phone);
    if (name) registered.add(person.phone);
    if (name !== person.savedName) {
      person.savedName = name;
      person.name = name || person.phone;
    }
  }
  state.phoneContacts = [...registered].map(number => known.get(number));
  saveDemo(true);

  const numbers = [...names.keys()].filter(number => !registered.has(number));
  let cursor = 0;
  function renderMatches() {
    const matches = [...registered].sort((a,b) => names.get(a).localeCompare(names.get(b)));
    list.innerHTML = (matches.length ? matches.map(number => row({
      visual: known.has(number) ? avatar(known.get(number)) :
        `<span class="avatar" style="--avatar-color:#d7f1e8" aria-hidden="true">${icon('person')}</span>`,
      title: names.get(number), subtitle: escapeHtml(number),
      action: 'pick-phonebook-contact', value: number
    })).join('') : '<p class="setting-description">No matching contacts yet.</p>') +
      (cursor < numbers.length ? '<p class="setting-description">Check contacts against वार्तालाप. Only phone numbers are sent for matching.</p><button type="button" class="text-button" data-check-contacts>Check more contacts</button>' : '');
    list.querySelectorAll('[data-action="pick-phonebook-contact"]').forEach(button => {
      button.onclick = () => {
        if (!active()) return;
        const number = button.dataset.value;
        const existing = known.get(number);
        if (existing) return actions['pick-chat'](existing);
        const form = dialog.querySelector('#phone-room-form');
        if (!form) return;
        relayOpenPhoneRoom([number], null, form, names.get(number));
      };
    });
    const check = list.querySelector('[data-check-contacts]');
    if (!check) return;
    check.onclick = async () => {
      check.disabled = true;
      try {
        const batch = numbers.slice(cursor, cursor + 30);
        const result = await relayPhoneRequest('lookup', {numbers:batch});
        if (!active()) return;
        if (result.error === 'slow_down') return announce('Contact checks are limited. Try again in a minute.');
        if (!Array.isArray(result.numbers)) throw Error();
        for (const number of result.numbers) if (batch.includes(number)) registered.add(number);
        cursor += batch.length;
        renderMatches();
      } catch {
        if (active()) announce('Could not check contacts. Check the connection and try again.');
      } finally { check.disabled = false; }
    };
  }
  renderMatches();
}
