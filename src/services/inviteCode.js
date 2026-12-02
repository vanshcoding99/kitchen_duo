const crypto = require('crypto');
const { ValidationError } = require('../errors');

// No 0, O, 1 or I, so a code read out loud across the kitchen cannot be misheard.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const INVITE_CODE_LENGTH = 6;
const CODE_PATTERN = new RegExp(`^[${ALPHABET}]{${INVITE_CODE_LENGTH}}$`);

function generateInviteCode(randomIndex = (max) => crypto.randomInt(max)) {
  let code = '';
  for (let position = 0; position < INVITE_CODE_LENGTH; position += 1) {
    code += ALPHABET[randomIndex(ALPHABET.length)];
  }
  return code;
}

// Returns null when no code was given, so "no code" and "a wrong code" stay different cases.
function normalizeInviteCode(value) {
  if (value === undefined || value === null) {
    return null;
  }
  if (typeof value !== 'string') {
    throw new ValidationError('Invite code must be text');
  }
  const code = value.trim().toUpperCase();
  if (code === '') {
    return null;
  }
  if (!CODE_PATTERN.test(code)) {
    throw new ValidationError(`Invite codes are ${INVITE_CODE_LENGTH} letters and numbers`);
  }
  return code;
}

module.exports = { generateInviteCode, normalizeInviteCode, INVITE_CODE_LENGTH };
