const { ConflictError, NotFoundError, ValidationError } = require('../errors');
const { maskEmail } = require('./leaderboard');
const { parseId } = require('./validation');
const {
  validateChallengeInput,
  validateActiveFlag,
  validateReport,
  validateResolution,
} = require('./moderationValidation');

function createModerationService({
  challengeRepository,
  reportRepository,
  cookRepository,
  auditLog,
  defaultChallenges,
  limits,
  clock = () => new Date(),
}) {
  // Until an admin adds a challenge, the built-in list from the config keeps the feature working.
  async function activeChallenges() {
    const active = await challengeRepository.listActive();
    return active.length > 0 ? active : defaultChallenges;
  }

  async function listChallenges() {
    const active = await challengeRepository.listActive();
    return {
      challenges: await challengeRepository.listAll(),
      usingDefaults: active.length === 0,
      defaults: defaultChallenges,
    };
  }

  async function createChallenge(actor, body) {
    const challenge = await challengeRepository.create(validateChallengeInput(body, limits));
    await auditLog.record(actor, 'challenge.create', challenge.title);
    return challenge;
  }

  async function setChallengeActive(actor, idParam, body) {
    const id = parseId(idParam);
    const active = validateActiveFlag(body);
    const challenge = await challengeRepository.setActive(id, active);
    if (!challenge) {
      throw new NotFoundError('Challenge not found');
    }
    await auditLog.record(actor, 'challenge.update', `${challenge.title}: ${active ? 'on' : 'off'}`);
    return challenge;
  }

  async function recentPhotos() {
    const rows = await cookRepository.recentPhotos(limits.recentPhotosSize);
    return rows.map((row) => ({
      id: row.id,
      name: maskEmail(row.email),
      recipe: row.recipe,
      photoUrl: row.photo_url,
      cookedAt: row.cooked_at,
    }));
  }

  async function reportPhoto(user, cookIdParam, body) {
    const cookId = parseId(cookIdParam);
    const reason = validateReport(body, limits);
    const cook = await cookRepository.findById(cookId);
    if (!cook) {
      throw new NotFoundError('Cook not found');
    }
    if (!cook.photo_url) {
      throw new ValidationError('This cook has no photo to report');
    }
    if (cook.user_id === user.id) {
      throw new ValidationError('You cannot report your own photo');
    }
    return reportRepository.create({ cookId, reporterId: user.id, reason, at: clock() });
  }

  async function listOpenReports() {
    const rows = await reportRepository.findOpen();
    return rows.map((row) => ({
      id: row.id,
      cookId: row.cook_id,
      photoUrl: row.photo_url,
      recipe: row.recipe,
      reason: row.reason,
      reportedBy: maskEmail(row.reporter),
      reportedAt: row.created_at,
    }));
  }

  async function resolveReport(actor, idParam, body) {
    const status = validateResolution(body);
    const id = parseId(idParam);
    const report = await reportRepository.findById(id);
    if (!report) {
      throw new NotFoundError('Report not found');
    }
    if (report.status !== 'open') {
      throw new ConflictError('This report has already been dealt with');
    }
    await reportRepository.resolve(report, status, clock());
    await auditLog.record(actor, 'report.resolve', `${status} photo on cook ${report.cook_id}`);
    return { id, status };
  }

  return {
    activeChallenges,
    listChallenges,
    createChallenge,
    setChallengeActive,
    recentPhotos,
    reportPhoto,
    listOpenReports,
    resolveReport,
  };
}

module.exports = { createModerationService };
