const crypto = require('crypto');
const { NotFoundError, ValidationError } = require('../errors');
const { parseId } = require('./validation');
const { validateChecklist, validateChecklistItem, validateChecked } = require('./checklistValidation');

const CODE_PATTERN = /^[a-f0-9]{8}$/;
const CODE_BYTES = 4;

function randomCode() {
  return crypto.randomBytes(CODE_BYTES).toString('hex');
}

function createChecklistService({ checklistRepository, limits, generateCode = randomCode }) {
  async function findListOrThrow(code) {
    // A code in the wrong format cannot exist, so there is no need to ask the database.
    const list = CODE_PATTERN.test(code) ? await checklistRepository.findByCode(code) : null;
    if (!list) {
      throw new NotFoundError('Checklist not found');
    }
    return list;
  }

  async function getChecklist(code) {
    const list = await findListOrThrow(code);
    const items = await checklistRepository.findItems(list.id);
    return { code: list.code, title: list.title, items };
  }

  async function createChecklist(userId, body) {
    const { title, items } = validateChecklist(body, limits);
    const list = await checklistRepository.create({ code: generateCode(), title, userId });
    for (const text of items) {
      await checklistRepository.addItem(list.id, text);
    }
    return getChecklist(list.code);
  }

  async function addItem(code, body) {
    const text = validateChecklistItem(body, limits);
    const list = await findListOrThrow(code);
    if ((await checklistRepository.countItems(list.id)) >= limits.maxChecklistItems) {
      throw new ValidationError(`A checklist can hold at most ${limits.maxChecklistItems} items`);
    }
    return checklistRepository.addItem(list.id, text);
  }

  async function setItemChecked(code, itemIdParam, body) {
    const itemId = parseId(itemIdParam, 'itemId');
    const checked = validateChecked(body);
    const list = await findListOrThrow(code);
    const item = await checklistRepository.setChecked(list.id, itemId, checked);
    if (!item) {
      throw new NotFoundError('Item not found on this checklist');
    }
    return item;
  }

  return { createChecklist, getChecklist, addItem, setItemChecked };
}

module.exports = { createChecklistService };
