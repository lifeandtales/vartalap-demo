'use strict';

const relayAndroidApp = location.origin === 'https://appassets.androidplatform.net' &&
  location.pathname === '/assets/relay/index.html';

const relayQuery = new URLSearchParams(location.search);
const relayAndroidPreview = relayIsLocalPreview(location) && relayQuery.get('preview') === 'android';
const relayAndroidLayout = relayAndroidApp || relayAndroidPreview;
const relayFirstLaunch = relayQuery.get('first-launch') === '1';
const relayNativeModeKey = 'relay-native-start-mode';
const relayMode = relayQuery.get('mode') || (relayAndroidApp ? relayStoredNativeMode() : null);
const relayPhoneDemo = (relayAndroidApp || relayIsLocalPreview(location)) && relayMode === 'phone-demo';
const relayConnectedAuth = false;

function relayStoredNativeMode() {
  try { return localStorage.getItem(relayNativeModeKey); }
  catch { return null; }
}

function relayOpenNativeMode(mode) {
  if (!relayAndroidApp) return;
  try {
    if (mode) localStorage.setItem(relayNativeModeKey, mode);
    else localStorage.removeItem(relayNativeModeKey);
  } catch { /* The URL still selects the requested mode for this launch. */ }
  location.href = mode ? '?mode=' + encodeURIComponent(mode) : location.pathname;
}

function relayIsLocalPreview({protocol, hostname}) {
  return protocol === 'file:' || (
    (protocol === 'http:' || protocol === 'https:') &&
    ['localhost', '127.0.0.1', '[::1]'].includes(hostname)
  );
}
const relayStorage = (() => {
  const prefix = relayPhoneDemo ? 'relay-phone-demo-' :
    relayConnectedAuth ? 'relay-connected-' : relayFirstLaunch ? 'relay-first-launch-' : 'relay-';
  const memory = new Map();
  let persistent = true;
  let tabStorage = true;

  function read(store, key, fallback) {
    const cacheKey = store + ':' + key;
    try {
      if (store === 'local' ? persistent : tabStorage) {
        const value = (store === 'local' ? localStorage : sessionStorage).getItem(prefix + key);
        return value === null ? fallback : JSON.parse(value);
      }
    } catch {
      if (store === 'local') persistent = false;
      else tabStorage = false;
    }
    return memory.has(cacheKey) ? structuredClone(memory.get(cacheKey)) : fallback;
  }

  function write(store, key, value) {
    memory.set(store + ':' + key, structuredClone(value));
    try {
      if (store === 'local' ? persistent : tabStorage) {
        (store === 'local' ? localStorage : sessionStorage).setItem(prefix + key, JSON.stringify(value));
      }
    } catch {
      if (store === 'local') persistent = false;
      else tabStorage = false;
    }
  }

  const directory = () => read('local', 'accounts-v1', {accounts: {}, pairs: {}});
  const client = read('tab', 'client-v1', null) || relayId();
  write('tab', 'client-v1', client);

  async function update(change) {
    const save = () => {
      const data = directory();
      const result = change(data);
      write('local', 'accounts-v1', data);
      return result;
    };
    if (!navigator.locks) return save();
    let entered = false;
    try {
      return await navigator.locks.request(prefix + 'accounts-v1', () => {
        entered = true;
        return save();
      });
    } catch (error) {
      if (entered) throw error;
      return save();
    }
  }

  const sessionStore = relayPhoneDemo || (relayAndroidApp && relayConnectedAuth) ? 'local' : 'tab';
  function saveData(id, value, durable = false) {
    const key = 'data-' + id;
    if (!durable) {
      write('local', key, value);
      return true;
    }
    try {
      const encoded = JSON.stringify(value);
      localStorage.setItem(prefix + key, encoded);
      memory.set('local:' + key, JSON.parse(encoded));
      return true;
    } catch {
      return false;
    }
  }
  return {
    client, directory, update, key: name => prefix + name,
    session: () => read(sessionStore, 'session-v1', null),
    setSession: session => write(sessionStore, 'session-v1', session),
    data: id => read('local', id ? 'data-' + id : 'demo-v1', {}),
    saveData
  };
})();

function relayId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), value => value.toString(16).padStart(2, '0')).join('');
}

function relayDigits(length) {
  return String(crypto.getRandomValues(new Uint32Array(1))[0] % (10 ** length)).padStart(length, '0');
}

const relayRegions = [
  ['IN', 'India', '91', true], ['US', 'United States', '1'], ['CA', 'Canada', '1'],
  ['GB', 'United Kingdom', '44', true], ['AU', 'Australia', '61', true],
  ['BD', 'Bangladesh', '880', true], ['BR', 'Brazil', '55'], ['CN', 'China', '86'],
  ['EG', 'Egypt', '20', true], ['FR', 'France', '33', true], ['DE', 'Germany', '49', true],
  ['ID', 'Indonesia', '62', true], ['IT', 'Italy', '39'], ['JP', 'Japan', '81', true],
  ['KE', 'Kenya', '254', true], ['MX', 'Mexico', '52'], ['NL', 'Netherlands', '31', true],
  ['NZ', 'New Zealand', '64', true], ['NG', 'Nigeria', '234', true], ['PK', 'Pakistan', '92', true],
  ['PH', 'Philippines', '63', true], ['SA', 'Saudi Arabia', '966', true], ['SG', 'Singapore', '65'],
  ['ZA', 'South Africa', '27', true], ['KR', 'South Korea', '82', true], ['ES', 'Spain', '34'],
  ['AE', 'United Arab Emirates', '971', true], ['VN', 'Vietnam', '84', true]
];

function relayNormalizeNumber(value, region) {
  const text = value.trim()
    .replace(/[０-９]/g, digit => String(digit.charCodeAt(0) - 0xff10))
    .replace(/[०-९]/g, digit => String(digit.charCodeAt(0) - 0x966))
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x6f0))
    .replace(/[\s().\u2010-\u2015-]/g, '');
  if (!/^\+?\d+$/.test(text)) return null;
  const country = relayRegions.find(([id]) => id === region);
  let number = text;
  if (number.startsWith('00')) number = '+' + number.slice(2);
  if (!number.startsWith('+')) {
    if (!country) return null;
    if (country[3]) number = number.replace(/^0/, '');
    if (country[2] === '1' && number.length === 11 && number.startsWith('1')) number = number.slice(1);
    number = '+' + country[2] + number;
  }
  return /^\+[1-9]\d{6,14}$/.test(number) ? number : null;
}

function relayCreateAccount(directory, number, previewOnly = false) {
  const account = {id: relayId(), number, previewOnly, newDeviceCheck: false, knownClients: [], devices: {}};
  if (!Object.keys(directory.accounts).length && !relayFirstLaunch) {
    const legacy = relayStorage.data(null);
    if (Object.keys(legacy).length) relayStorage.saveData(account.id, legacy);
  }
  directory.accounts[account.id] = account;
  return account;
}

function relayAccountForNumber(directory, number) {
  return Object.values(directory.accounts).find(account => account.number === number);
}

function relayCurrentAccount(directory, session) {
  const account = directory.accounts[session?.accountId];
  return account?.devices[session?.deviceId] ? account : null;
}

function relayAddDevice(account, client, label) {
  const deviceId = relayId();
  for (const [id, device] of Object.entries(account.devices)) {
    if (device.client === client) delete account.devices[id];
  }
  account.devices[deviceId] = {label, client, signedIn: Date.now()};
  if (!account.knownClients.includes(client)) account.knownClients.push(client);
  return {accountId: account.id, deviceId};
}
