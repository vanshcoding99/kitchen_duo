import { api, el, fillRecipeSelect, showMessage } from './api.js';
import { askConfirm, askToLogIn, startPage, weekdayShort } from './layout.js';

const MS_PER_WEEK = 7 * 24 * 60 * 60 * 1000;

let week = null;
let selectedDay = null;
let weekParam = null;

function shiftWeek(weeks) {
  const start = new Date(`${week.weekStarts}T00:00:00Z`);
  weekParam = new Date(start.getTime() + weeks * MS_PER_WEEK).toISOString().slice(0, 10);
  loadWeek();
}

function renderWeek() {
  document.getElementById('week-label').textContent = `Week of ${week.weekStarts}`;
  const strip = document.getElementById('week');
  strip.textContent = '';
  const today = new Date().toISOString().slice(0, 10);
  for (const day of week.days) {
    const tile = el('button', '', 'day');
    tile.type = 'button';
    tile.classList.toggle('has-dinner', day.meal !== null);
    tile.classList.toggle('today', day.date === today);
    tile.setAttribute('aria-pressed', String(selectedDay !== null && selectedDay.date === day.date));
    tile.append(
      el('span', weekdayShort(day.weekday), 'weekday'),
      el('span', String(Number(day.date.slice(8))), 'date'),
      el('span', day.meal === null ? 'Add dinner' : `${day.meal.name} (${day.meal.servings})`, 'dinner')
    );
    tile.addEventListener('click', () => openEditor(day));
    strip.appendChild(tile);
  }
}

function openEditor(day) {
  selectedDay = day;
  renderWeek();
  const editor = document.getElementById('editor');
  editor.hidden = false;
  document.getElementById('editor-title').textContent = `${day.weekday} ${day.date}`;
  document.getElementById('editor-current').textContent =
    day.meal === null ? 'Nothing planned yet.' : `Planned: ${day.meal.name} for ${day.meal.servings}.`;
  document.getElementById('remove-dinner').hidden = day.meal === null;
  if (day.meal !== null) {
    document.getElementById('recipe').value = String(day.meal.recipeId);
    document.getElementById('servings').value = String(day.meal.servings);
  }
  document.getElementById('editor-message').textContent = '';
}

async function saveDinner(replace) {
  const message = document.getElementById('editor-message');
  const recipeId = Number(document.getElementById('recipe').value);
  const servings = Number(document.getElementById('servings').value);
  try {
    const saved = await api(`/me/plan/${selectedDay.date}`, { method: 'PUT', body: { recipeId, servings, replace } });
    await loadWeek();
    showMessage(message, `${saved.replaced ? 'Replaced with' : 'Saved'} ${saved.meal.name} for ${saved.meal.servings}.`);
  } catch (error) {
    if (error.status !== 409) {
      showMessage(message, error.message, true);
      return;
    }
    const recipeName = document.getElementById('recipe').selectedOptions[0].textContent;
    const confirmed = await askConfirm({
      title: 'Replace this dinner?',
      text: `${selectedDay.meal ? selectedDay.meal.name : 'A dinner'} is planned for ${selectedDay.weekday}. Replace it with ${recipeName}?`,
      confirmLabel: 'Replace dinner',
    });
    if (confirmed) {
      await saveDinner(true);
    }
  }
}

async function removeDinner() {
  const confirmed = await askConfirm({
    title: 'Remove this dinner?',
    text: `${selectedDay.meal.name} will be taken off ${selectedDay.weekday} for everyone in your kitchen.`,
    confirmLabel: 'Remove dinner',
  });
  if (!confirmed) {
    return;
  }
  try {
    await api(`/me/plan/${selectedDay.date}`, { method: 'DELETE' });
    await loadWeek();
  } catch (error) {
    showMessage(document.getElementById('editor-message'), error.message, true);
  }
}

function describeLine(line) {
  const amount = [line.amount, line.unit].filter((part) => part !== null).join(' ');
  return amount === '' ? line.item : `${amount} ${line.item}`;
}

async function renderGroceries() {
  const list = await api(`/me/plan/grocery-list${weekParam ? `?week=${weekParam}` : ''}`);
  const table = document.getElementById('grocery');
  const body = table.querySelector('tbody');
  body.textContent = '';
  for (const line of list.items) {
    const row = el('tr');
    const amount = [line.amount, line.unit].filter((part) => part !== null).join(' ') || 'some';
    row.append(el('td', line.item), el('td', amount), el('td', line.recipes.join(', '), 'muted'));
    body.appendChild(row);
  }
  const empty = list.items.length === 0;
  table.hidden = empty;
  document.getElementById('grocery-empty').hidden = !empty;
  document.getElementById('share-list').hidden = empty;
  return list;
}

let currentList = null;

async function loadWeek() {
  week = await api(`/me/plan${weekParam ? `?week=${weekParam}` : ''}`);
  if (selectedDay !== null) {
    selectedDay = week.days.find((day) => day.date === selectedDay.date) || null;
  }
  renderWeek();
  if (selectedDay !== null) {
    openEditor(selectedDay);
  }
  currentList = await renderGroceries();
}

async function shareList() {
  const message = document.getElementById('share-message');
  try {
    const created = await api('/checklists', {
      method: 'POST',
      body: { title: `Shopping for the week of ${week.weekStarts}`, items: currentList.items.map(describeLine) },
    });
    message.className = 'message ok';
    message.textContent = 'Checklist ready. ';
    const link = el('a', `Open it (code ${created.code})`);
    link.href = `checklist.html?code=${created.code}`;
    message.appendChild(link);
  } catch (error) {
    showMessage(message, error.message, true);
  }
}

document.getElementById('dinner-form').addEventListener('submit', (event) => {
  event.preventDefault();
  saveDinner(false);
});
document.getElementById('remove-dinner').addEventListener('click', removeDinner);
document.getElementById('previous-week').addEventListener('click', () => shiftWeek(-1));
document.getElementById('next-week').addEventListener('click', () => shiftWeek(1));
document.getElementById('share-list').addEventListener('click', shareList);

const user = await startPage();
if (user === null) {
  askToLogIn(document.getElementById('page'), 'plan dinners with your kitchen');
} else {
  fillRecipeSelect(document.getElementById('recipe'), await api('/recipes'));
  const kitchen = await api('/me/household');
  document.getElementById('kitchen-line').textContent =
    `Plan one dinner a day. Everyone in ${kitchen.name} sees and edits the same week.`;
  await loadWeek();
}
