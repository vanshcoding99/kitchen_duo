const { ValidationError } = require('../errors');
const { CHALLENGE_TYPES } = require('./challenges');
const { requireObject, isBlank } = require('./validation');

const RESOLUTIONS = Object.freeze({ hide: 'hidden', dismiss: 'dismissed' });

function validateChallengeInput(body, limits) {
  const { title, type, target } = requireObject(body);
  if (isBlank(title) || title.trim().length > limits.maxRecipeNameLength) {
    throw new ValidationError(`Challenge title must be 1 to ${limits.maxRecipeNameLength} characters`);
  }
  if (!CHALLENGE_TYPES.includes(type)) {
    throw new ValidationError(`Challenge type must be one of: ${CHALLENGE_TYPES.join(', ')}`);
  }
  const targetInRange = Number.isInteger(target) && target >= 1 && target <= limits.maxChallengeTarget;
  if (!targetInRange) {
    throw new ValidationError(`Target must be a whole number from 1 to ${limits.maxChallengeTarget}`);
  }
  return { title: title.trim(), type, target };
}

function validateActiveFlag(body) {
  const { active } = requireObject(body);
  if (typeof active !== 'boolean') {
    throw new ValidationError('active must be true or false');
  }
  return active;
}

function validateReport(body, limits) {
  const { reason } = requireObject(body);
  const trimmed = typeof reason === 'string' ? reason.trim() : '';
  const lengthOk = trimmed.length >= limits.minReportReasonLength && trimmed.length <= limits.maxReportReasonLength;
  if (!lengthOk) {
    throw new ValidationError(
      `Give a reason of ${limits.minReportReasonLength} to ${limits.maxReportReasonLength} characters`
    );
  }
  return trimmed;
}

function validateResolution(body) {
  const { action } = requireObject(body);
  if (!Object.hasOwn(RESOLUTIONS, action)) {
    throw new ValidationError('action must be "hide" or "dismiss"');
  }
  return RESOLUTIONS[action];
}

module.exports = { validateChallengeInput, validateActiveFlag, validateReport, validateResolution };
