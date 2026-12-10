'use strict';

const onboarding = document.querySelector('#onboarding');
const profileShortcut = document.querySelector('.profile-shortcut');
const sampleNumber = '+1 202-555-0142';
const demoPhoneNumber = relayNormalizeNumber(sampleNumber);
const demoPin = '2468';
const codeLifetime = 5 * 60_000;
const pairLifetime = 10 * 60_000;
const computerPreview = location.hash === '#link';
const firstLaunchEntry = relayFirstLaunch && !new URLSearchParams(location.search).has('session') && !computerPreview;
const localDemoEntry = relayIsLocalPreview(location) && !relayQuickSetup && !relayFirstLaunch && !computerPreview && !relayConnectedAuth && !relayPhoneDemo;
let relaySession = firstLaunchEntry ? null : relayStorage.session();
let relayFlow;
let pendingPair = null;
let pairingTimer;
let alreadyBusy = false;
let verificationGeneration = 0;
let connectedExpiryTimer;
let relayPhoneDraft = {region: 'IN', number: ''};

function relayActiveAccount() {
  return relayCurrentAccount(relayStorage.directory(), relaySession);
}

function relayFailure(message) {
  const feedback = (dialog.open ? dialog : onboarding).querySelector('.auth-feedback');
  if (feedback) feedback.textContent = message;
  else announce(message);
}

function relayForm(id, fields, buttonText) {
  return `<form id="${id}" class="auth-form">${fields}
    <p class="auth-feedback" role="alert"></p>
    <button class="primary-button" type="submit">${buttonText}</button>
  </form>`;
}

function relayAction(label, action, value = '', classes = 'text-button') {
  return `<button class="${classes}" type="button" data-action="${action}" data-value="${escapeHtml(value)}">${label}</button>`;
}

function relayShowOnboarding({eyebrow, title, description, content}) {
  workspace.hidden = true;
  profileShortcut.hidden = true;
  onboarding.hidden = false;
  onboarding.innerHTML = `
    <div class="onboarding-art" aria-hidden="true">
      <div class="relay-orbit orbit-outer"></div><div class="relay-orbit orbit-middle"></div><div class="relay-orbit orbit-inner"></div>
      <div class="relay-art-mark">${icon('logo')}</div>
      <span class="relay-orbit-dot dot-upper"></span><span class="relay-orbit-dot dot-lower"></span>
    </div>
    <div class="onboarding-pane">
      <div class="auth-content">
        <div class="auth-eyebrow"><span></span>${eyebrow}</div>
        <h1 tabindex="-1">${title}</h1>
        <p class="auth-description">${description}</p>
        ${content}
      </div>
    </div>`;
}

function relayPhoneFields(region, number) {
  return `<label class="field-label" for="relay-region">Country or region</label>
    <select class="text-field auth-input" name="region" id="relay-region">
      ${relayRegions.map(([id, name, prefix]) => `<option value="${id}" ${region === id ? 'selected' : ''}>${name} (+${prefix})</option>`).join('')}
      <option value="" ${region ? '' : 'selected'}>Other · enter full international number</option>
    </select>
    <label class="field-label" for="relay-phone">Phone number</label>
    <div class="phone-field">
      <span id="relay-prefix" aria-hidden="true">${relayPrefix(region)}</span>
      <input class="text-field auth-input" id="relay-phone" type="tel" name="phone" autocomplete="tel" maxlength="32"
        placeholder="Phone number" value="${escapeHtml(number)}" aria-describedby="relay-phone-hint" required>
    </div>
    <p id="relay-phone-hint" class="auth-hint">Use your local number or start with + and the country code.</p>`;
}

function relayPrefix(region) {
  const prefix = relayRegions.find(([id]) => id === region)?.[2];
  return prefix ? '+' + prefix : '+';
}

function relayWelcome(message = '') {
  verificationGeneration++;
  relayFlow = null;
  relayShowOnboarding({
    eyebrow: relayQuickSetup ? 'ACCOUNT SETUP' : relayConnectedAuth ? 'LIVE MESSAGING' : relayPhoneDemo ? 'LOCAL PHONE LOGIN DEMO' : 'MESSAGES, CALLS & STORIES',
    title: 'Welcome to वार्तालाप',
    description: 'Enter your phone number to create an account or pick up where you left off.',
    content: relayForm('relay-phone-form', relayPhoneFields(relayPhoneDraft.region, relayPhoneDraft.number),
      relayConnectedAuth ? 'Send verification code' : 'Continue') +
      (relayQuickSetup ? `<p class="auth-demo-note">${icon('lock')}<span>Your account and chats stay ${relayAndroidApp ? 'on this device' : 'in this browser'} for now.</span></p>` :
      relayPhoneDemo ? `<p class="auth-demo-note">${icon('lock')}<span>Demo sign-in accepts any six digits. The account stays on this device.</span></p>` :
      relayConnectedAuth ? `<div class="onboarding-options">${relayAction('Sign in to an existing email account', 'relay-live-email')}</div>
        <p class="auth-demo-note">${icon('lock')}<span>Your phone number is private. New accounts choose a username after verification.</span></p>` :
      `<div class="onboarding-options">${relayAction('Use a demo number', 'relay-sample')}
        ${relayAction('Link with phone', 'relay-show-pair')}</div>
      <p class="auth-demo-note">${icon('lock')}<span>Local preview. Verification codes appear here on screen.</span></p>`)
  });
  if (message) relayFailure(message);
}

function relayShowConnectedEmail(create = false, email = '', message = '') {
  verificationGeneration++;
  relayFlow = null;
  const heading = create ? 'Create your account' : 'Sign in with email';
  const description = create ? 'Use an email address you can access to confirm your account.' :
    'Sign in to send live messages to other वार्तालाप users.';
  const switchMode = create ? relayAction('Sign in instead', 'relay-live-email') :
    relayAction('Create an account', 'relay-live-signup');
  const back = relayAction('Use phone number', 'relay-welcome');
  relayShowOnboarding({
    eyebrow: 'LIVE MESSAGING',
    title: heading,
    description,
    content: relayForm(create ? 'relay-live-signup-form' : 'relay-live-email-form', `
      <label class="field-label" for="relay-test-email">Email</label>
      <input class="text-field" id="relay-test-email" type="email" name="email" value="${escapeHtml(email)}" autocomplete="username" required>
      <label class="field-label" for="relay-test-password">Password</label>
      <input class="text-field" id="relay-test-password" type="password" name="password"
        autocomplete="${create ? 'new-password' : 'current-password'}" ${create ? 'minlength="8"' : ''} required>`, create ? 'Create account' : 'Sign in') +
      `<div class="onboarding-options">${switchMode}${back}</div>`
  });
  if (message) relayFailure(message);
}

async function relaySubmitConnectedEmail(form, create = false) {
  if (!relayConnectedAuth) return;
  const data = new FormData(form);
  const email = data.get('email').trim();
  const password = data.get('password');
  const submit = form.querySelector('[type="submit"]');
  const label = submit.textContent;
  submit.disabled = true;
  submit.textContent = create ? 'Creating account…' : 'Signing in…';
  form.setAttribute('aria-busy', 'true');
  try {
    await relayCompleteConnectedSignIn(() => relaySupabaseAuth(create ? 'signup' : 'token?grant_type=password', {
      method: 'POST', body: {email, password}
    }), {email}, {create});
  } finally {
    if (form.isConnected) {
      form.removeAttribute('aria-busy');
      submit.disabled = false;
      submit.textContent = label;
    }
  }
}

function relayOtp(number, kind, extra = {}) {
  verificationGeneration++;
  relayFlow = {number, kind, code: relayDigits(6), expires: Date.now() + codeLifetime, ...extra};
  relayShowCode();
}

function relayShowCode() {
  const flow = relayFlow;
  const connected = flow.kind === 'supabase';
  const changing = flow.kind !== 'sign-in' && !connected;
  const title = flow.kind === 'current' ? 'Verify current number'
    : flow.kind === 'new' ? 'Verify new number' : 'Verify your number';
  const description = relayPhoneDemo ? `Enter any six digits to continue with <strong class="account-number">${escapeHtml(flow.number)}</strong>.` :
    `Enter the ${connected ? 'verification' : '6-digit demo'} code for <strong class="account-number">${escapeHtml(flow.number)}</strong>.`;
  const content = relayForm('relay-code-form',
    `${connected || relayPhoneDemo ? '' : `<div class="auth-code-display"><span>Demo verification code</span><strong>${flow.code}</strong></div>`}
     <label class="field-label" for="relay-code">Verification code</label>
     <input class="text-field auth-input code-input" id="relay-code" name="code" autocomplete="one-time-code"
       inputmode="numeric" maxlength="${connected ? 10 : 6}" placeholder="000000" required>`, 'Verify number') +
    `<div class="onboarding-options">
      ${changing ? relayAction('Cancel', 'close-dialog') : relayAction('Edit number', 'relay-welcome')}
      ${relayPhoneDemo ? '' : relayAction(connected ? 'Resend code' : 'Resend demo code', 'relay-resend')}
    </div>`;
  if (changing) showDialog(title, `<p>${description}</p>${content}`);
  else relayShowOnboarding({eyebrow: 'PHONE VERIFICATION', title, description, content});
  (changing ? dialog : onboarding).querySelector('h1, h2')?.setAttribute('tabindex', '-1');
  (changing ? dialog : onboarding).querySelector('h1, h2')?.focus();
}

function relayStartConnectedOtp(number, resend = false) {
  const generation = verificationGeneration;
  return relayRun(async () => {
    try {
      await relayRequestConnectedCode(number, resend);
      if (generation !== verificationGeneration) return;
      verificationGeneration++;
      relayFlow = {kind: 'supabase', number};
      relayShowCode();
      if (resend) announce('New verification code requested');
    } catch (error) {
      if (generation === verificationGeneration) relayFailure(relayConnectedAuthFeedback(error));
    }
  });
}

async function relaySubmitPhone(form) {
  const data = new FormData(form);
  const number = relayNormalizeNumber(data.get('phone'), data.get('region'));
  if (!number) {
    relayFailure('Enter a phone number with a country code or choose a region.');
    return;
  }
  if (form.id === 'relay-phone-form') {
    relayPhoneDraft = {number: data.get('phone'), region: data.get('region')};
    if (relayQuickSetup) return relayBeginQuickSetup(number);
    if (relayConnectedAuth) return relayStartConnectedOtp(number);
    relayOtp(number, 'sign-in');
    return;
  }
  const directory = relayStorage.directory();
  const account = relayCurrentAccount(directory, relaySession);
  if (!account || account.id !== relayFlow?.accountId || account.number !== relayFlow.original) {
    relayFailure('Your account changed. Start the number change again.');
    return;
  }
  if (relayAccountForNumber(directory, number)) {
    relayFailure(number === account.number ? 'Enter a different phone number.' : 'That phone number already belongs to another वार्तालाप account.');
    return;
  }
  relayOtp(number, 'new', {accountId: account.id, original: account.number, deviceId: relaySession.deviceId});
}

async function relayRun(task) {
  if (alreadyBusy) return;
  alreadyBusy = true;
  try {
    await task();
  } catch {
    relayFailure('This preview could not save the change. Try again.');
  } finally {
    alreadyBusy = false;
  }
}

function relayShowDeviceCheck(flow) {
  relayFlow = {...flow, kind: 'security'};
  relayShowOnboarding({
    eyebrow: 'NEW DEVICE CHECK',
    title: 'Confirm this device',
    description: 'Your account has the optional demo PIN check enabled for new browser sessions.',
    content: relayForm('relay-pin-form',
      `<div class="auth-code-display"><span>Demo PIN</span><strong>${demoPin}</strong></div>
      <label class="field-label" for="relay-pin">Device PIN</label>
      <input class="text-field auth-input code-input" id="relay-pin" name="pin" inputmode="numeric" maxlength="4"
        placeholder="0000" required>`, 'Confirm and sign in') +
      `<div class="onboarding-options">${relayAction('Use another number', 'relay-welcome')}</div>`
  });
  onboarding.querySelector('h1').focus();
}

function relayLinkedLabel() {
  if (relayAndroidApp) return 'वार्तालाप for Android';
  return /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) ? 'Phone browser' : 'Computer browser';
}

function relayStartSession(session, message = '') {
  clearTimeout(pairingTimer);
  relaySession = session;
  relayStorage.setSession(session);
  if (relayFirstLaunch && !new URLSearchParams(location.search).has('session')) {
    const url = new URL(location.href);
    url.searchParams.set('session', '1');
    try { history.replaceState(null, '', url); } catch { /* Keep the visible preview usable. */ }
  }
  relayShowWorkspace(session);
  if (message) announce(message);
}

function relayShowWorkspace(session) {
  verificationGeneration++;
  relayFlow = null;
  pendingPair = null;
  if (dialog.open) dialog.close();
  onboarding.hidden = true;
  onboarding.replaceChildren();
  detail.replaceChildren();
  workspace.hidden = false;
  profileShortcut.hidden = false;
  relayRestoreAccountData(session);
  render({keepScroll: false});
  if (relayConnectedAuth) {
    clearTimeout(connectedExpiryTimer);
    connectedExpiryTimer = setTimeout(() => relayLeaveSession('Your sign-in expired. Request a new code.'), Math.max(0, session.expiresAt - Date.now()));
    relayStartLiveChats(session);
  }
}

function relayRestoreAccountData(session, resetNavigation = true) {
  const saved = relayStorage.data(session.accountId);
  const account = relayCurrentAccount(relayStorage.directory(), session);
  const name = account?.username || saved.profile?.name || account?.email?.split('@')[0];
  restoreDemo(name ? {...saved, profile: {name, about: saved.profile?.about || ''}} : saved, resetNavigation);
}

function relayCompletePhoneSignIn(flow, confirmedDevice = false) {
  const generation = verificationGeneration;
  return relayRun(async () => {
    const outcome = await relayStorage.update(directory => {
      if (generation !== verificationGeneration) return {cancelled: true};
      if (flow.expires <= Date.now()) return {error: 'That code expired. Request another demo code.'};
      let account = relayAccountForNumber(directory, flow.number);
      if (confirmedDevice && account?.id !== flow.accountId) {
        return {error: 'That account changed. Start sign-in again.'};
      }
      if (account?.newDeviceCheck && !account.knownClients.includes(relayStorage.client) && !confirmedDevice) {
        return {securityCheck: true, accountId: account.id};
      }
      const created = !account;
      if (created) account = relayCreateAccount(directory, flow.number);
      account.previewOnly = relayPhoneDemo;
      if (localDemoEntry) directory.previewAccountId = account.id;
      const session = relayAddDevice(account, relayStorage.client, relayLinkedLabel());
      return {created, session};
    });

    if (outcome.cancelled) return;
    if (outcome.error) relayFailure(outcome.error);
    else if (outcome.securityCheck) relayShowDeviceCheck({...flow, accountId: outcome.accountId});
    else relayStartSession(outcome.session, outcome.created ? 'Your demo account is ready' : 'Welcome back');
  });
}

function relayCompleteConnectedSignIn(verify, identity, {codeFlow = false, create = false} = {}) {
  const generation = verificationGeneration;
  return relayRun(async () => {
    let verified;
    try {
      verified = await verify();
    } catch (error) {
      if (generation === verificationGeneration) {
        let message = 'Sign-in is unavailable. Try again.';
        if (codeFlow) message = relayConnectedAuthFeedback(error, true);
        else if (error.code === 'email_not_confirmed') message = 'Confirm your email first, then return here to sign in.';
        else if (error.code === 'email_address_not_authorized' || error.code === 'over_email_send_rate_limit') {
          message = 'This project could not send the confirmation email. Use an account created in the Supabase dashboard.';
        } else if (create && error.code === 'weak_password') {
          message = 'Choose a stronger password and try again.';
        } else if (create) {
          message = 'The account could not be created. If you already registered, try signing in.';
        } else if (error.status === 400 || error.status === 401) message = 'The email or password was not accepted.';
        relayFailure(message);
      }
      return;
    }
    if (generation !== verificationGeneration) return;
    if (create && !verified.access_token) {
      relayShowConnectedEmail(false, identity.email, 'Check your inbox for a confirmation email, then return here to sign in.');
      return;
    }
    const id = relaySupabaseAccountId(verified.user);
    const expiresAt = Date.now() + Number(verified.expires_in) * 1000;
    if (!id || !verified.access_token || !Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
      return relayFailure('Supabase returned an incomplete sign-in. Request a new code.');
    }
    const number = relayVerifiedPhone(verified.user);
    if (codeFlow && number !== identity.number) return relayFailure('Supabase did not verify this phone number. Request a new code.');
    const session = await relayStorage.update(directory => {
      if (generation !== verificationGeneration) return null;
      if (!directory.accounts[id]) {
        directory.accounts[id] = {id, devices: {}, knownClients: []};
        relayStorage.saveData(id, {chats: {}, calls: [], stories: []});
      }
      const account = directory.accounts[id];
      if (number) account.number = number;
      if (identity.email) account.email = verified.user.email || identity.email;
      return {...relayAddDevice(account, relayStorage.client, relayLinkedLabel()), accessToken: verified.access_token, expiresAt};
    });
    if (session && generation === verificationGeneration) {
      relaySession = session;
      relayStorage.setSession(session);
      await relayContinueConnectedSession(session, number, generation);
    }
  });
}

async function relayContinueConnectedSession(session, number, generation) {
  if (!number) {
    if (relayActiveAccount()?.number) return relayLeaveSession('Verify your phone number again to continue.');
    return relayStartSession(session);
  }
  await relayStorage.update(directory => {
    const account = relayCurrentAccount(directory, session);
    if (account) account.number = number;
  });
  if (generation !== verificationGeneration) return;
  let username;
  try {
    username = await relayFetchPhoneUsername(session.accessToken, session.accountId);
  } catch (error) {
    if (generation !== verificationGeneration) return;
    if (error.status === 401) return relayLeaveSession('Your verification expired. Request a new code.');
    relayShowOnboarding({
      eyebrow: 'ACCOUNT SETUP',
      title: 'Could not load your username',
      description: 'Your phone is verified. Try loading your account again.',
      content: `<div class="onboarding-options">${relayAction('Try again', 'relay-retry-profile')}
        ${relayAction('Use another number', 'relay-cancel-profile')}</div>`
    });
    return;
  }
  if (generation !== verificationGeneration) return;
  if (!username) return relayShowUsername(number);
  await relayCacheUsername(session, username);
  if (generation === verificationGeneration) relayStartSession(session);
}

function relayBeginQuickSetup(number) {
  const generation = ++verificationGeneration;
  return relayRun(async () => {
    const session = await relayStorage.update(directory => {
      if (generation !== verificationGeneration) return null;
      const account = relayAccountForNumber(directory, number);
      return account?.username ? relayAddDevice(account, relayStorage.client, relayLinkedLabel()) : null;
    });
    if (generation !== verificationGeneration) return;
    if (session) return relayStartSession(session, 'Welcome back');
    relayFlow = {kind: 'quick-username', number};
    relayShowUsername(number);
  });
}

function relayShowUsername(number) {
  relayShowOnboarding({
    eyebrow: 'ACCOUNT SETUP',
    title: 'Choose a username',
    description: `Your username will be linked to <strong class="account-number">${escapeHtml(number)}</strong>${relayQuickSetup ? ' here' : ''}. You can change it in Settings.`,
    content: relayForm('relay-username-form', `
      <label class="field-label" for="relay-username">Username</label>
      <input class="text-field auth-input" id="relay-username" name="username"
        autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="24" aria-describedby="relay-username-hint" required>
      <p id="relay-username-hint" class="auth-hint">Start with a letter. Use 3–24 letters, numbers or underscores.</p>`, 'Create account') +
      `<div class="onboarding-options">${relayAction('Use another number', relayQuickSetup ? 'relay-welcome' : 'relay-cancel-profile')}</div>`
  });
  onboarding.querySelector('h1').focus();
}

async function relayCacheUsername(session, username) {
  await relayStorage.update(directory => {
    const account = relayCurrentAccount(directory, session);
    if (account) account.username = username;
  });
}

async function relayUpdatePhoneUsername(form, rename) {
  const session = relaySession;
  if (!relayQuickSetup && (!relayConnectedAuth || !session?.accessToken || !relayActiveAccount()?.number)) return;
  const values = new FormData(form);
  const requested = relayNormalizeUsername(values.get('username'));
  const feedback = form.querySelector('.auth-feedback');
  feedback.textContent = '';
  if (!requested) {
    feedback.textContent = 'Use 3–24 letters, numbers or underscores, starting with a letter.';
    return;
  }
  const submit = form.querySelector('[type="submit"]');
  submit.disabled = true;
  try {
    if (relayQuickSetup && !rename) {
      const signup = await relaySaveQuickUsername(requested, false, session);
      if (signup && form.isConnected && relaySession === session) relayStartSession(signup, 'Your local account is ready');
      return;
    }
    const username = relayQuickSetup
      ? await relaySaveQuickUsername(requested, true, session)
      : await relaySavePhoneUsername(session.accessToken, requested, rename);
    if (relaySession !== session) return;
    if (typeof username !== 'string' || relayNormalizeUsername(username) !== username) throw new Error('Invalid username response.');
    if (!relayQuickSetup) await relayCacheUsername(session, username);
    if (relaySession !== session) return;
    if (!rename) return relayStartSession(session, 'Your account is ready');
    state.profile = {name: username, about: values.get('about').trim()};
    saveDemo();
    render();
    announce('Profile saved');
  } catch (error) {
    if (relaySession === session) feedback.textContent = error.code === '23505' ? 'That username is taken. Choose another.' :
      'Your username could not be saved. Try again.';
  } finally {
    if (submit.isConnected) submit.disabled = false;
  }
}

function relaySaveQuickUsername(username, rename, session) {
  const flow = relayFlow;
  return relayStorage.update(directory => {
    if (relaySession !== session) return null;
    if (!rename && (flow?.kind !== 'quick-username' || relayFlow !== flow)) return null;
    let account = rename ? relayCurrentAccount(directory, session) : relayAccountForNumber(directory, flow.number);
    if (rename && !account?.username) return null;
    if (!rename && account?.username) return relayAddDevice(account, relayStorage.client, relayLinkedLabel());
    if (Object.values(directory.accounts).some(other => other.id !== account?.id && other.username === username)) {
      const error = new Error('Username is already taken locally.');
      error.code = '23505';
      throw error;
    }
    if (!account) {
      account = relayCreateAccount(directory, flow.number);
      relayStorage.saveData(account.id, {chats: {}, stories: [], calls: []});
    }
    account.username = username;
    return rename ? username : relayAddDevice(account, relayStorage.client, relayLinkedLabel());
  });
}

function relaySubmitCode(form) {
  const flow = relayFlow;
  const entered = new FormData(form).get('code').trim();
  if (flow?.kind === 'supabase') {
    if (!/^\d{6,10}$/.test(entered)) return relayFailure('Enter the numeric verification code.');
    return relayCompleteConnectedSignIn(() => relayVerifyConnectedCode(flow.number, entered), {number: flow.number}, {codeFlow: true});
  }
  if (!flow || flow.expires <= Date.now()) {
    relayFailure('That code expired. Request another demo code.');
    return;
  }
  if (relayPhoneDemo && flow.kind === 'sign-in') {
    if (!/^\d{6}$/.test(entered)) return relayFailure('Enter six digits to continue in demo mode.');
    return relayCompletePhoneSignIn(flow);
  }
  if (entered !== flow.code) {
    relayFailure('That code doesn’t match. Try the 6-digit demo code shown above.');
    return;
  }
  if (flow.kind === 'sign-in') return relayCompletePhoneSignIn(flow);
  const account = relayActiveAccount();
  if (account?.id !== flow.accountId || account?.number !== flow.original || relaySession.deviceId !== flow.deviceId) {
    relayFailure('Your account changed. Start the number change again.');
    return;
  }
  if (flow.kind === 'current') {
    verificationGeneration++;
    relayFlow = {...flow, kind: 'new-number-form'};
    showDialog('Enter new number', `<p>Use an unused number. Your conversations, groups, settings and linked sessions stay with this account.</p>
      ${relayForm('relay-new-phone-form', relayPhoneFields('IN', ''), 'Continue')}`);
    return;
  }
  if (flow.kind === 'new') return relayCommitNumberChange(flow);
}

function relayCommitNumberChange(flow) {
  const generation = verificationGeneration;
  return relayRun(async () => {
    const error = await relayStorage.update(directory => {
      if (generation !== verificationGeneration || !dialog.open) return 'cancelled';
      const account = relayCurrentAccount(directory, relaySession);
      if (account?.id !== flow.accountId || account?.number !== flow.original || relaySession.deviceId !== flow.deviceId) {
        return 'Your account changed. Start the number change again.';
      }
      if (flow.expires <= Date.now()) return 'That code expired. Request another demo code.';
      if (relayAccountForNumber(directory, flow.number)) return 'That number is already in use. Start again with a different number.';
      account.number = flow.number;
      account.previewOnly = false;
      return '';
    });
    if (error === 'cancelled') return;
    if (error) return relayFailure(error);
    dialog.close();
    relayFlow = null;
    renderDetail(false);
    announce('Phone number changed');
  });
}

function relayAccountSettings() {
  const account = relayActiveAccount();
  if (!account) return '';
  if (relayQuickSetup) return `
    <div class="setting-option"><span><strong>Username</strong><small>@${escapeHtml(account.username)}</small></span></div>
    <div class="setting-option"><span><strong>Phone number</strong><small class="account-number">${escapeHtml(account.number)}</small></span></div>
    <div class="setting-option"><span><strong>Sign out</strong><small>Return to account setup.</small></span>${relayAction('Sign out', 'relay-sign-out-prompt')}</div>
    <p class="setting-description">Account and chat data stay ${relayAndroidApp ? 'on this device' : 'in this browser'}.</p>`;
  if (relayPhoneDemo) return `
    <div class="setting-option"><span><strong>Demo phone number</strong><small class="account-number">${escapeHtml(account.number)}</small></span></div>
    <div class="setting-option"><span><strong>Sign out</strong><small>Return to phone demo sign-in.</small></span>${relayAction('Sign out', 'relay-sign-out-prompt')}</div>
  `;
  if (relayConnectedAuth) return `
    ${account.username ? `<div class="setting-option"><span><strong>Username</strong><small>@${escapeHtml(account.username)}</small></span></div>` : ''}
    <div class="setting-option"><span><strong>${account.number ? 'Verified phone number' : 'Signed in as'}</strong><small class="account-number">${escapeHtml(account.number || account.email || '')}</small></span></div>
    <div class="setting-option"><span><strong>Your account ID</strong><small>Share it with another tester to start a live chat.</small></span>
      ${relayAction('Copy ID', 'relay-copy-live-id')}</div>
    <div class="setting-option"><span><strong>Sign out</strong><small>Sign out on this device.</small></span>
      ${relayAction('Sign out', 'relay-sign-out-prompt')}</div>
    <p class="setting-description">Text is relayed through Supabase while members are online. Chat history stays ${relayAndroidApp ? 'on this device' : 'in this browser'}.</p>`;
  return `
    <div class="setting-option"><span><strong>${account.previewOnly ? 'Demo phone number' : 'Verified phone number'}</strong><small class="account-number">${account.number}</small></span>
      ${relayAction('Change number', 'relay-change-number')}</div>
    <label class="setting-option"><span><strong>Check new devices</strong><small>Ask for a demo PIN when signing in from a new browser session.</small></span>
      <input type="checkbox" class="switch" role="switch" id="relay-new-device-check" ${account.newDeviceCheck ? 'checked' : ''}></label>
    <div class="setting-option"><span><strong>Sign out</strong><small>Return to the welcome screen on this device.</small></span>
      ${relayAction('Sign out', 'relay-sign-out-prompt')}</div>
    <p class="setting-description">Account details and verification are simulated ${relayAndroidLayout ? 'on this device' : 'in this browser'}.</p>`;
}

function relayDeviceSettings() {
  if (relayConnectedAuth) return '<p>Linked devices are unavailable in the Supabase sign-in preview.</p>';
  const account = relayActiveAccount();
  if (!account) return '';
  const entries = Object.entries(account.devices).sort(([idA, a], [idB, b]) =>
    Number(idB === relaySession.deviceId) - Number(idA === relaySession.deviceId) || b.signedIn - a.signedIn);
  const linking = relayAndroidLayout
    ? '<p>Computer pairing is available in the browser prototype.</p>'
    : `<p>Use a second tab in the same browser to try linking a computer. You can sign out an active session below.</p>
      <div class="device-controls">
        ${relayAction('Scan a QR code', 'relay-scan', '', 'primary-button')}
        <a class="text-button" href="#link" target="_blank" rel="noopener">Open computer preview</a>
      </div>`;
  return `<div class="device-intro"><strong>Manage your sessions</strong>${linking}</div>
  <h3 class="list-label">Active sessions</h3>
  ${entries.map(([id, device]) => {
    const current = id === relaySession.deviceId;
    const when = new Date(device.signedIn).toLocaleString([], {dateStyle: 'medium', timeStyle: 'short'});
    return `<div class="setting-option device-row"><span class="setting-icon">${icon('devices')}</span>
      <span class="device-row-copy"><strong>${escapeHtml(device.label === 'Relay for Android' ? 'वार्तालाप for Android' : device.label)}</strong>
      <small>${current ? 'This session' : 'Signed in ' + escapeHtml(when)}</small></span>
      ${current ? '' : relayAction('Sign out', 'relay-remote-prompt', id)}
    </div>`;
  }).join('')}`;
}

function relayToggleDeviceCheck(input) {
  const enabled = input.checked;
  input.disabled = true;
  relayRun(async () => {
    const saved = await relayStorage.update(directory => {
      const account = relayCurrentAccount(directory, relaySession);
      if (!account) return false;
      account.newDeviceCheck = enabled;
      return true;
    });
    if (saved) announce(enabled ? 'New device check enabled' : 'New device check disabled');
  }).finally(() => { input.disabled = false; });
}

function relayLeaveSession(message) {
  clearTimeout(connectedExpiryTimer);
  if (relayConnectedAuth) relayStopLiveChats();
  relaySession = null;
  relayStorage.setSession(null);
  if (dialog.open) dialog.close();
  sidebar.replaceChildren();
  detail.replaceChildren();
  navigation.replaceChildren();
  relayPhoneDraft = {region: 'IN', number: ''};
  relayWelcome(message);
}

function relaySignOut(deviceId) {
  const session = relaySession;
  if (!session) return;
  return relayRun(async () => {
    if (relayConnectedAuth && deviceId === session.deviceId) {
      relayLeaveSession('You signed out of वार्तालाप.');
      await relayStorage.update(directory => {
        const account = relayCurrentAccount(directory, session);
        if (account) delete account.devices[deviceId];
      });
      await relaySupabaseAuth('logout?scope=local', {method: 'POST', token: session.accessToken}).catch(() => {});
      return;
    }
    const removed = await relayStorage.update(directory => {
      const account = relayCurrentAccount(directory, session);
      if (!account?.devices[deviceId]) return false;
      delete account.devices[deviceId];
      return true;
    });
    if (!removed) return relayFailure('That session is no longer active.');
    if (deviceId === session.deviceId) relayLeaveSession('You signed out of वार्तालाप.');
    else {
      dialog.close();
      renderDetail(false);
      announce('Device signed out');
    }
  });
}

function relayRenderPair(pair) {
  relayShowOnboarding({
    eyebrow: 'LINK A COMPUTER',
    title: 'Link with your phone',
    description: 'On your signed-in वार्तालाप tab, open Settings → Linked devices → Scan a QR code.',
    content: `<div class="pair-card">
      <canvas role="img" aria-label="Pairing QR code. The same code is available as text." id="relay-pair-qr"></canvas>
      <div><span>Pairing code</span><strong class="account-number">${pair.code.slice(0, 4)} ${pair.code.slice(4)}</strong></div>
    </div>
    <p class="auth-hint" role="status">Waiting for approval in your other tab. This code expires in 10 minutes.</p>
    <div class="onboarding-options">${relayAction('Back to phone sign-in', 'relay-cancel-pair')}</div>`
  });
  relayPairingQr(document.querySelector('#relay-pair-qr'), pair.code);
}

function relayStartPair() {
  if (relayActiveAccount()) return;
  const generation = ++verificationGeneration;
  return relayRun(async () => {
    const token = relayId();
    const pair = await relayStorage.update(directory => {
      if (generation !== verificationGeneration) return null;
      for (const [id, pending] of Object.entries(directory.pairs)) {
        if (pending.expires <= Date.now()) delete directory.pairs[id];
      }
      let code = relayDigits(8);
      while (Object.values(directory.pairs).some(pending => pending.code === code)) code = relayDigits(8);
      directory.pairs[token] = {
        code, expires: Date.now() + pairLifetime, label: 'Linked computer', client: relayStorage.client
      };
      return directory.pairs[token];
    });
    if (!pair) return;
    pendingPair = token;
    relayRenderPair(pair);
    clearTimeout(pairingTimer);
    pairingTimer = setTimeout(relayCheckPair, pairLifetime);
  });
}

function relayCancelPair() {
  const token = pendingPair;
  pendingPair = null;
  clearTimeout(pairingTimer);
  relayWelcome();
  if (token) relayRun(() => relayStorage.update(directory => { delete directory.pairs[token]; }));
}

function relayScanDialog() {
  if (!relayActiveAccount()) return;
  const requests = Object.values(relayStorage.directory().pairs)
    .filter(pair => !pair.session && pair.client !== relayStorage.client && pair.expires > Date.now());

  showDialog('Scan a QR code', `<p>Simulate a scan from a computer preview tab, or enter the 8-digit code shown beneath its QR.</p>
    ${requests.map(pair => `<div class="setting-option"><span><strong>${escapeHtml(pair.label)}</strong><small class="account-number">${pair.code.slice(0, 4)} ${pair.code.slice(4)}</small></span>
      ${relayAction('Simulate scan', 'relay-review-pair', pair.code)}</div>`).join('')}
    ${relayForm('relay-scan-form', '<label class="field-label" for="relay-pair-code">Pairing code</label><input class="text-field auth-input code-input" id="relay-pair-code" name="code" inputmode="numeric" maxlength="12" placeholder="0000 0000" required>', 'Review request')}`);
}

function relayReviewPair(code) {
  const account = relayActiveAccount();
  const normalized = code.replace(/[\s-]/g, '');
  const pair = Object.values(relayStorage.directory().pairs).find(item =>
    item.code === normalized && !item.session && item.client !== relayStorage.client && item.expires > Date.now());
  if (!account || !pair) return relayFailure('That code is unavailable or expired. Open a new code on the computer.');
  relayFlow = {kind: 'approve-pair', accountId: account.id, deviceId: relaySession.deviceId, code: normalized};
  showDialog('Approve this computer?', `<p>Allow <strong>${escapeHtml(pair.label)}</strong> to open this वार्तालाप demo account? Only approve a code you recognize.</p>
    <p class="auth-feedback" role="alert"></p>
    <div class="dialog-actions">${relayAction('Cancel', 'close-dialog')}${relayAction('Approve computer', 'relay-approve-pair', '', 'primary-button')}</div>`);
}

function relayApprovePair() {
  const flow = relayFlow;
  if (flow?.kind !== 'approve-pair') return;
  return relayRun(async () => {
    const approved = await relayStorage.update(directory => {
      if (!dialog.open || relayFlow !== flow) return false;
      const account = relayCurrentAccount(directory, relaySession);
      if (account?.id !== flow.accountId || relaySession.deviceId !== flow.deviceId) return false;
      const pair = Object.values(directory.pairs).find(item =>
        item.code === flow.code && !item.session && item.client !== relayStorage.client && item.expires > Date.now());
      if (!pair) return false;
      pair.session = relayAddDevice(account, pair.client, pair.label);
      return true;
    });
    if (!approved) return relayFailure('That request is no longer available.');
    dialog.close();
    relayFlow = null;
    renderDetail(false);
    announce('Computer linked');
  });
}

function relayCheckPair() {
  if (!pendingPair) return;
  const directory = relayStorage.directory();
  const pair = directory.pairs[pendingPair];
  if (!pair || pair.expires <= Date.now()) {
    pendingPair = null;
    relayWelcome('That pairing code expired. Generate a new one to link a computer.');
    return;
  }
  if (!pair.session || !relayCurrentAccount(directory, pair.session)) return;
  const token = pendingPair;
  relayStartSession(pair.session, 'This computer is linked');
  relayStorage.update(latest => { delete latest.pairs[token]; }).catch(() => {});
}

Object.assign(actions, {
  'relay-welcome': () => relayWelcome(),
  'relay-live-email': () => {
    if (relayConnectedAuth) relayShowConnectedEmail();
  },
  'relay-live-signup': () => {
    if (relayConnectedAuth) relayShowConnectedEmail(true);
  },
  'relay-cancel-profile': () => relaySignOut(relaySession?.deviceId),
  'relay-retry-profile': relayRestoreConnectedSession,
  'relay-copy-live-id': async () => {
    const id = relayActiveAccount()?.id;
    if (!relayConnectedAuth || !id) return;
    const uuid = id.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
    try {
      await navigator.clipboard.writeText(uuid);
      announce('Account ID copied');
    } catch {
      showDialog('Your account ID', `<p>${escapeHtml(uuid)}</p>`);
    }
  },
  'relay-sample': () => {
    const region = onboarding.querySelector('#relay-region');
    const phone = onboarding.querySelector('#relay-phone');
    region.value = 'US';
    phone.value = sampleNumber;
    relayUpdatePhonePrefix(phone);
    phone.focus();
  },
  'relay-resend': () => {
    if (relayFlow?.kind === 'supabase') return relayStartConnectedOtp(relayFlow.number, true);
    if (relayFlow?.code) {
      verificationGeneration++;
      relayFlow.code = relayDigits(6);
      relayFlow.expires = Date.now() + codeLifetime;
      relayShowCode();
      announce('New demo code ready');
    }
  },
  'relay-change-number': () => {
    if (relayPhoneDemo) return;
    const account = relayActiveAccount();
    if (account) relayOtp(account.number, 'current', {accountId: account.id, original: account.number, deviceId: relaySession.deviceId});
  },
  'relay-sign-out-prompt': () => confirmAction('Sign out', 'Sign out on this device?', 'relay-sign-out', relaySession.deviceId),
  'relay-remote-prompt': id => confirmAction('Sign out device', 'End this linked वार्तालाप session? The device will return to the welcome screen.', 'relay-sign-out', id),
  'relay-sign-out': relaySignOut,
  'relay-show-pair': relayStartPair,
  'relay-cancel-pair': relayCancelPair,
  'relay-scan': relayScanDialog,
  'relay-review-pair': relayReviewPair,
  'relay-approve-pair': relayApprovePair
});

Object.assign(formActions, {
  'relay-phone-form': relaySubmitPhone,
  'relay-live-email-form': form => relaySubmitConnectedEmail(form),
  'relay-live-signup-form': form => relaySubmitConnectedEmail(form, true),
  'relay-new-phone-form': relaySubmitPhone,
  'relay-code-form': relaySubmitCode,
  'relay-username-form': form => relayUpdatePhoneUsername(form, false),
  'relay-pin-form': form => {
    const flow = relayFlow;
    if (flow?.kind !== 'security' || new FormData(form).get('pin').trim() !== demoPin) return relayFailure('That PIN doesn’t match. Try the demo PIN shown above.');
    return relayCompletePhoneSignIn(flow, true);
  },
  'relay-scan-form': form => relayReviewPair(new FormData(form).get('code'))
});

function relayUpdatePhonePrefix(field) {
  const form = field.closest('form');
  const phone = form.elements.phone;
  const prefix = form.querySelector('#relay-prefix');
  prefix.textContent = relayPrefix(form.elements.region.value);
  prefix.hidden = /^\s*(\+|00)/.test(phone.value);
}

document.addEventListener('input', event => {
  if (event.target.matches('#relay-phone, #relay-region')) relayUpdatePhonePrefix(event.target);
});

dialog.addEventListener('close', () => {
  if (['current', 'new', 'new-number-form', 'approve-pair'].includes(relayFlow?.kind)) {
    verificationGeneration++;
    relayFlow = null;
  }
});

window.addEventListener('storage', event => {
  if (event.key === relayStorage.key('accounts-v1')) {
    if (pendingPair) relayCheckPair();
    if (relaySession && !relayActiveAccount()) relayLeaveSession('This device was signed out.');
    else if (relaySession && state.tab === 'settings' && ['account', 'devices'].includes(state.setting)) renderDetail(false);
  }
  if (relaySession && event.key === relayStorage.key('data-' + relaySession.accountId)) {
    if (workspace.hidden) return;
    relayRestoreAccountData(relaySession, false);
    render({scrollToEnd: false});
  }
});

window.addEventListener('focus', () => {
  if (pendingPair) relayCheckPair();
  if (relaySession && !relayActiveAccount()) relayLeaveSession('This device was signed out.');
});

async function relayOpenLocalDemo() {
  try {
    const session = await relayStorage.update(directory => {
      if (relayCurrentAccount(directory, relaySession)) return relaySession;
      const account = directory.accounts[directory.previewAccountId] ||
        relayAccountForNumber(directory, demoPhoneNumber) || relayCreateAccount(directory, demoPhoneNumber, true);
      directory.previewAccountId = account.id;
      return relayAddDevice(account, relayStorage.client, relayAndroidApp ? 'वार्तालाप for Android' : 'Local demo browser');
    });
    relayStartSession(session);
  } catch {
    relayWelcome('The local demo session could not open. You can still try phone sign-in.');
  }
}

async function relayRestoreConnectedSession() {
  const session = relaySession;
  if (!relayActiveAccount() || !session?.accessToken || !(session.expiresAt > Date.now())) {
    return relayLeaveSession('');
  }
  relayShowOnboarding({
    eyebrow: 'LIVE MESSAGING', title: 'Opening वार्तालाप',
    description: 'Checking your saved session.',
    content: '<p class="auth-demo-note" role="status">Connecting…</p>'
  });
  const generation = verificationGeneration;
  try {
    const user = await relaySupabaseAuth('user', {token: session.accessToken});
    if (generation !== verificationGeneration) return;
    if (relaySupabaseAccountId(user) !== session.accountId) return relayLeaveSession('Sign in again to continue.');
    await relayContinueConnectedSession(session, relayVerifiedPhone(user), generation);
  } catch (error) {
    if (generation !== verificationGeneration) return;
    if (error.status === 401 || error.status === 403) relayLeaveSession('Sign in again to continue.');
    else relayWelcome('The saved sign-in could not be checked. Reload to retry or sign in again.');
  }
}

restoreDemo();
if (relayConnectedAuth) {
  relayRestoreConnectedSession();
} else if (relayActiveAccount()) relayShowWorkspace(relaySession);
else if (computerPreview && !relayQuickSetup) {
  relayWelcome();
  relayStartPair();
} else if (localDemoEntry) relayOpenLocalDemo();
else relayWelcome();
