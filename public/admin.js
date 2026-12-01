import { api, el, showMessage } from './api.js';

const keyInput = document.getElementById('key');
const statsTable = document.getElementById('stats');
const statsMessage = document.getElementById('stats-message');
const recipeMessage = document.getElementById('recipe-message');

const STAT_LABELS = {
  recipes: 'Recipes',
  ingredients: 'Ingredients',
  users: 'Users',
  cooks: 'Cooks logged',
  checklists: 'Checklists',
};

function adminHeaders() {
  return { 'x-api-key': keyInput.value };
}

function parseNumber(text) {
  if (text === undefined || text.trim() === '') {
    return undefined;
  }
  return Number(text);
}

// "paneer, 400, g" becomes { item: 'paneer', amount: 400, unit: 'g' }; amount and unit are optional.
function parseIngredientLines(text) {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')
    .map((line) => {
      const [item, amount, unit] = line.split(',').map((part) => part.trim());
      return { item, amount: parseNumber(amount), unit: unit || undefined };
    });
}

async function showStats() {
  try {
    const stats = await api('/admin/stats', { headers: adminHeaders() });
    const body = statsTable.querySelector('tbody');
    body.textContent = '';
    for (const [key, label] of Object.entries(STAT_LABELS)) {
      const row = el('tr');
      row.append(el('td', label), el('td', String(stats[key])));
      body.appendChild(row);
    }
    statsTable.hidden = false;
    statsMessage.textContent = '';
  } catch (error) {
    statsTable.hidden = true;
    showMessage(statsMessage, error.message, true);
  }
}

async function saveRecipe(event) {
  event.preventDefault();
  const headers = adminHeaders();
  try {
    const recipe = await api('/recipes', {
      method: 'POST',
      headers,
      body: {
        name: document.getElementById('name').value,
        servings: Number(document.getElementById('servings').value),
        instructions: document.getElementById('instructions').value,
      },
    });
    for (const ingredient of parseIngredientLines(document.getElementById('ingredients').value)) {
      await api(`/recipes/${recipe.id}/ingredients`, { method: 'POST', headers, body: ingredient });
    }
    showMessage(recipeMessage, `Saved "${recipe.name}".`);
    event.target.reset();
  } catch (error) {
    showMessage(recipeMessage, error.message, true);
  }
}

document.getElementById('load-stats').addEventListener('click', showStats);
document.getElementById('recipe-form').addEventListener('submit', saveRecipe);
