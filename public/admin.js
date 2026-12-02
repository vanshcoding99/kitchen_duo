import { api, el, showMessage } from './api.js';
import { askConfirm, startPage } from './layout.js';

const message = document.getElementById('message');
const keyInput = document.getElementById('key');

const STAT_LABELS = {
  recipes: 'Recipes',
  ingredients: 'Ingredients',
  users: 'Accounts',
  cooks: 'Cooks logged',
  checklists: 'Shared checklists',
};
const TYPE_LABELS = { cooks: 'Meals cooked', distinctDishes: 'Different dishes', points: 'Points earned' };
const ACTION_LABELS = {
  'recipe.create': 'Added a recipe',
  'ingredient.add': 'Added an ingredient',
  'challenge.create': 'Added a challenge',
  'challenge.update': 'Turned a challenge on or off',
  'report.resolve': 'Dealt with a reported photo',
};

// A logged-in admin needs no key; the key is for setting up before anyone has an admin account.
function admin(path, options = {}) {
  const headers = keyInput.value === '' ? {} : { 'x-api-key': keyInput.value };
  return api(path, { ...options, headers });
}

function fail(error) {
  showMessage(message, error.message, true);
}

async function showTotals() {
  const stats = await admin('/admin/stats');
  const body = document.querySelector('#stats tbody');
  body.textContent = '';
  for (const [key, label] of Object.entries(STAT_LABELS)) {
    const row = el('tr');
    row.append(el('td', label), el('td', String(stats[key]), 'number'));
    body.appendChild(row);
  }
}

function parseIngredientLines(text) {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')
    .map((line) => {
      const [item, amount, unit] = line.split(',').map((part) => part.trim());
      return { item, amount: amount ? Number(amount) : undefined, unit: unit || undefined };
    });
}

async function saveRecipe(event) {
  event.preventDefault();
  const value = (id) => document.getElementById(id).value;
  try {
    const recipe = await admin('/recipes', {
      method: 'POST',
      body: {
        name: value('name'),
        category: value('category'),
        servings: Number(value('servings')),
        imageUrl: value('image'),
        ingredients: parseIngredientLines(value('ingredients'))
          .map((line) => [line.amount, line.unit, line.item].filter(Boolean).join(' '))
          .join(', '),
        instructions: value('instructions'),
      },
    });
    for (const ingredient of parseIngredientLines(value('ingredients'))) {
      await admin(`/recipes/${recipe.id}/ingredients`, { method: 'POST', body: ingredient });
    }
    showMessage(message, `Saved ${recipe.name}.`);
    event.target.reset();
  } catch (error) {
    fail(error);
  }
}

async function showChallenges() {
  const data = await admin('/admin/challenges');
  document.getElementById('challenge-mode').textContent = data.usingDefaults
    ? 'No challenges are turned on, so the app rotates through its built-in list. Add one to take over.'
    : 'One challenge from the list below is used each week, in order.';
  const body = document.querySelector('#challenges tbody');
  body.textContent = '';
  for (const challenge of data.challenges) {
    const row = el('tr');
    const toggle = el('button', challenge.active ? 'Turn off' : 'Turn on', challenge.active ? 'danger' : 'quiet');
    toggle.type = 'button';
    toggle.style.margin = '0';
    toggle.addEventListener('click', async () => {
      try {
        await admin(`/admin/challenges/${challenge.id}`, { method: 'PATCH', body: { active: !challenge.active } });
        await showChallenges();
      } catch (error) {
        fail(error);
      }
    });
    const action = el('td');
    action.appendChild(toggle);
    row.append(el('td', challenge.title), el('td', TYPE_LABELS[challenge.type]), el('td', String(challenge.target), 'number'));
    row.append(el('td', challenge.active ? 'On' : 'Off'), action);
    body.appendChild(row);
  }
}

async function addChallenge(event) {
  event.preventDefault();
  try {
    const created = await admin('/admin/challenges', {
      method: 'POST',
      body: {
        title: document.getElementById('challenge-title').value,
        type: document.getElementById('challenge-type').value,
        target: Number(document.getElementById('challenge-target').value),
      },
    });
    showMessage(message, `Added "${created.title}".`);
    event.target.reset();
    await showChallenges();
  } catch (error) {
    fail(error);
  }
}

async function resolve(report, action) {
  if (action === 'hide') {
    const confirmed = await askConfirm({
      title: 'Hide this photo?',
      text: 'It will disappear from the community page for everyone.',
      confirmLabel: 'Hide photo',
    });
    if (!confirmed) {
      return;
    }
  }
  try {
    await admin(`/admin/reports/${report.id}/resolve`, { method: 'POST', body: { action } });
    showMessage(message, action === 'hide' ? 'Photo hidden.' : 'Report dismissed. The photo stays up.');
    await showReports();
  } catch (error) {
    fail(error);
  }
}

async function showReports() {
  const reports = await admin('/admin/reports');
  const grid = document.getElementById('reports');
  grid.textContent = '';
  for (const report of reports) {
    const figure = el('figure');
    const image = el('img');
    image.src = report.photoUrl;
    image.alt = `Reported photo of ${report.recipe}`;
    const caption = el('figcaption');
    caption.append(el('strong', report.recipe), el('br'), el('span', `"${report.reason}" from ${report.reportedBy}`, 'muted'));
    const hide = el('button', 'Hide photo', 'danger');
    hide.type = 'button';
    hide.addEventListener('click', () => resolve(report, 'hide'));
    const keep = el('button', 'Keep it', 'quiet');
    keep.type = 'button';
    keep.addEventListener('click', () => resolve(report, 'dismiss'));
    caption.append(el('br'), hide, ' ', keep);
    figure.append(image, caption);
    grid.appendChild(figure);
  }
  document.getElementById('reports-empty').hidden = reports.length > 0;
}

async function showAudit() {
  const entries = await admin('/admin/audit-log');
  const body = document.querySelector('#audit tbody');
  body.textContent = '';
  for (const entry of entries) {
    const row = el('tr');
    const when = new Date(entry.at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
    row.append(el('td', when, 'muted'), el('td', entry.actor), el('td', ACTION_LABELS[entry.action] || entry.action));
    row.appendChild(el('td', entry.details || ''));
    body.appendChild(row);
  }
}

const TABS = {
  totals: showTotals,
  recipes: async () => {},
  challenges: showChallenges,
  reports: showReports,
  audit: showAudit,
};

async function openTab(name) {
  for (const tab of Object.keys(TABS)) {
    document.getElementById(`show-${tab}`).setAttribute('aria-selected', String(tab === name));
    document.getElementById(`tab-${tab}`).hidden = tab !== name;
  }
  message.textContent = '';
  try {
    await TABS[name]();
  } catch (error) {
    fail(error);
  }
}

for (const tab of Object.keys(TABS)) {
  document.getElementById(`show-${tab}`).addEventListener('click', () => openTab(tab));
}
keyInput.addEventListener('change', () => openTab('totals'));
document.getElementById('recipe-form').addEventListener('submit', saveRecipe);
document.getElementById('challenge-form').addEventListener('submit', addChallenge);

const user = await startPage();
if (user !== null && user.isAdmin) {
  document.getElementById('key-box').hidden = true;
  await openTab('totals');
}
