'use strict';

const relaySupabaseOrigin = 'https://uerfhveqfpuhqlsnhfbw.supabase.co';
const relaySupabasePublishableKey = 'sb_publishable_WKLNMN51d2ECUx8y_Y38wg_adsciev8';

function relaySupabaseAuth(path, options) {
  return relaySupabaseRequest('/auth/v1/' + path, options);
}

async function relaySupabaseRequest(path, {body, token, method = 'GET', keepalive = false} = {}) {
  const headers = {apikey: relaySupabasePublishableKey};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = 'Bearer ' + token;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(relaySupabaseOrigin + path, {
      method, headers, body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal, cache: 'no-store', redirect: 'error', keepalive
    });
    if (response.status === 204) return null;
    const data = await response.json().catch(() => null);
    if (!response.ok || !data) {
      const error = new Error('Supabase request failed.');
      error.status = response.status;
      error.code = data?.error_code || data?.code;
      throw error;
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

function relaySupabaseAccountId(user) {
  const id = user?.id?.replaceAll('-', '').toLowerCase();
  return /^[a-f0-9]{32}$/.test(id || '') ? id : null;
}

function relayVerifiedPhone(user) {
  if (!user?.phone_confirmed_at || typeof user.phone !== 'string' || !user.phone) return null;
  return relayNormalizeNumber(user.phone.startsWith('+') ? user.phone : '+' + user.phone);
}

async function relayFetchPhoneUsername(token, accountId) {
  const uuid = accountId.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
  const rows = await relaySupabaseRequest('/rest/v1/vartalap_phone_profiles?select=username&user_id=eq.' + uuid, {token});
  if (!Array.isArray(rows)) throw new Error('Invalid profile response.');
  return rows[0]?.username ?? null;
}

function relaySavePhoneUsername(token, username, rename) {
  return relaySupabaseRequest('/rest/v1/rpc/set_vartalap_phone_username', {
    method: 'POST', token, body: {requested_username: username, rename_profile: rename}
  });
}

async function relayRequestConnectedCode(number, resend = false) {
  const settings = await relaySupabaseAuth('settings');
  if (!settings.external?.phone) {
    const error = new Error('Phone sign-in is disabled.');
    error.code = 'phone_provider_disabled';
    throw error;
  }
  return relaySupabaseAuth(resend ? 'resend' : 'otp', {
    method: 'POST',
    body: resend ? {phone: number, type: 'sms'} : {phone: number, create_user: true, channel: 'sms'}
  });
}

function relayVerifyConnectedCode(number, token) {
  return relaySupabaseAuth('verify', {method: 'POST', body: {phone: number, token, type: 'sms'}});
}

function relayConnectedAuthFeedback(error, verifying = false) {
  if (error.code === 'phone_provider_disabled') return 'Phone sign-in is disabled in this Supabase project.';
  if (error.code === 'sms_send_failed') return 'The SMS provider could not send the verification code.';
  if (error.status === 429) return 'Too many attempts. Wait before trying again.';
  if (error.status >= 400 && error.status < 500 && verifying) return 'The code is invalid or expired. Check it or request a new code.';
  return verifying ? 'Verification is unavailable. Try again.' : 'A code could not be requested. Check your connection and try again.';
}
