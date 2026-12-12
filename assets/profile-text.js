'use strict';

// Keep the accepted character units in sync with profile_text_validation.sql.
// A letter and its combining marks, a flag, or a joined emoji count as one.
const relayProfileEmojiBase = String.raw`(?:(?![0-9#*\p{Regional_Indicator}\p{Emoji_Modifier}])\p{Emoji})`;
const relayProfileEmojiPart = String.raw`(?:\p{Emoji_Modifier_Base}\uFE0F?\p{Emoji_Modifier}|${relayProfileEmojiBase}\uFE0F?)`;
const relayProfileEmoji = String.raw`(?:[0-9#*]\uFE0F?\u20E3|\p{Regional_Indicator}{2}|\u{1F3F4}\u{E0067}\u{E0062}(?:\u{E0065}\u{E006E}\u{E0067}|\u{E0073}\u{E0063}\u{E0074}|\u{E0077}\u{E006C}\u{E0073})\u{E007F}|${relayProfileEmojiPart}(?:\u200D${relayProfileEmojiPart}){0,3})`;
const relayProfilePunctuation = String.raw`[.,_’';:!?"()…–—।॥-]`;
const relayProfileUnits = {
  name: new RegExp(String.raw`${relayProfileEmoji}|[\p{L}\p{Nd}]\p{M}*| `, 'gu'),
  about: new RegExp(String.raw`${relayProfileEmoji}|[\p{L}\p{Nd}]\p{M}*| |${relayProfilePunctuation}`, 'gu')
};
const relayProfileFields = {
  name: {label: 'Profile name', limit: 30, hint: 'Letters, numbers, spaces and emojis.'},
  about: {label: 'Bio', limit: 100, hint: 'Letters, numbers, spaces, emojis and basic punctuation.'}
};

function relayProfileTextState(value, field) {
  const {limit, hint} = relayProfileFields[field];
  const units = value.match(relayProfileUnits[field]) || [];
  const valid = units.join('') === value;
  const length = valid ? units.length : [...value].length;
  const error = !valid ? 'Use only ' + hint[0].toLowerCase() + hint.slice(1) :
    length > limit ? `Use ${limit} characters or fewer.` : '';
  return {length, limit, error};
}

function relayDisplayProfileName() {
  return state.profile.profileName ?? relayActiveAccount()?.username ?? '';
}

function relayProfileField(field, value) {
  const id = `profile-${field}`;
  const {label, hint} = relayProfileFields[field];
  const {length, limit} = relayProfileTextState(value, field);
  const attrs = `class="text-field" id="${id}" name="${field}" data-profile-field="${field}" aria-describedby="${id}-hint ${id}-count ${id}-error"`;
  return `<div class="profile-field">
    <label for="${id}">${label}${field === 'name' && relayPhoneRegistration ? ' (optional)' : ''}
      ${field === 'about' ? `<textarea ${attrs} rows="2">${escapeHtml(value)}</textarea>` :
        `<input ${attrs} value="${escapeHtml(value)}" autocomplete="nickname"${relayPhoneRegistration ? '' : ' required'}>`}
    </label>
    <div class="profile-field-meta">
      <small id="${id}-hint">${hint}</small><small class="profile-field-count" id="${id}-count">${length}/${limit}</small>
    </div>
    <p id="${id}-error" class="auth-feedback" role="alert"></p>
  </div>`;
}

function relayShowProfileFieldState(input) {
  const value = relayProfileTextState(input.value, input.dataset.profileField);
  const changed = input.value !== input.defaultValue;
  const error = changed ? value.error : '';
  const field = input.closest('.profile-field');
  field.querySelector('.profile-field-count').textContent = `${value.length}/${value.limit}`;
  const feedback = field.querySelector('.auth-feedback');
  if (feedback.textContent !== error) feedback.textContent = error;
  input.toggleAttribute('aria-invalid', Boolean(error));
  return !error;
}

function relayRestoreProfileDraft(previous, focusedName) {
  const current = document.querySelector('#profile-form');
  if (!current) return;
  for (const old of previous.querySelectorAll('[data-profile-field]')) {
    const input = current.elements[old.name];
    if (old.value !== old.defaultValue) {
      input.value = old.value;
      relayShowProfileFieldState(input);
    }
    if (old.name === focusedName) {
      input.focus({preventScroll: true});
      input.setSelectionRange(old.selectionStart, old.selectionEnd, old.selectionDirection);
    }
  }
}

function relaySaveProfileForm(form) {
  const inputs = [form.elements.name, form.elements.about];
  const invalid = inputs.filter(input => !relayShowProfileFieldState(input));
  if (invalid.length) return invalid[0].focus();
  const [name, about] = inputs.map(input => input.value.trim());
  const changes = {};
  if (relayPhoneRegistration) {
    if (inputs[0].value !== inputs[0].defaultValue) {
      state.profile.profileName = name;
      changes['Profile name'] = name;
    }
    if (inputs[1].value !== inputs[1].defaultValue) {
      state.profile.about = about;
      changes.About = about;
    }
  } else {
    if (!name) return;
    state.profile = {name, about};
  }
  for (const input of inputs) input.defaultValue = input.value;
  if (Object.keys(changes).length) relayQueueAccountSettings(changes);
  else if (!relayPhoneRegistration) saveDemo();
  render();
  announce('Profile saved');
}
