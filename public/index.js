import { api, describeIngredient, el, showMessage } from './api.js';
import { askConfirm, startPage } from './layout.js';
import { dishArt } from './art.js';
import { parallax } from './fx.js';

const MAX_SERVINGS = 100;
const SEARCH_DELAY_MS = 250;

const searchInput = document.getElementById('search');
const categorySelect = document.getElementById('category');
const recipeList = document.getElementById('recipes');
const detail = document.getElementById('detail');

let user = null;
let selected = null;
let servings = 2;
let searchTimer = null;
const quickPlan = [];

async function loadCategories() {
  for (const category of await api('/recipes/categories')) {
    const option = el('option', category);
    option.value = category;
    categorySelect.appendChild(option);
  }
}

async function loadRecipes() {
  const query = new URLSearchParams();
  if (searchInput.value.trim() !== '') {
    query.set('search', searchInput.value.trim());
  }
  if (categorySelect.value !== '') {
    query.set('category', categorySelect.value);
  }
  try {
    const recipes = await api(`/recipes?${query}`);
    renderList(recipes);
  } catch (error) {
    document.getElementById('count').textContent = error.message;
  }
}

function renderList(recipes) {
  recipeList.textContent = '';
  const count = document.getElementById('count');
  count.textContent = recipes.length === 1 ? '1 recipe' : `${recipes.length} recipes`;
  if (recipes.length === 0) {
    count.textContent = 'No recipes match. Try another word or clear the category.';
  }
  for (const recipe of recipes) {
    const button = el('button', recipe.name);
    button.type = 'button';
    button.dataset.id = String(recipe.id);
    const thumb = el('span', '', 'thumb');
    thumb.innerHTML = dishArt(recipe.name, recipe.category);
    button.prepend(thumb);
    button.setAttribute('aria-pressed', String(selected !== null && selected.id === recipe.id));
    if (recipe.category) {
      button.appendChild(el('span', recipe.category, 'category'));
    }
    button.addEventListener('click', () => selectRecipe(recipe.id));
    const item = el('li');
    item.appendChild(button);
    recipeList.appendChild(item);
  }
}

async function selectRecipe(id) {
  try {
    selected = await api(`/recipes/${id}`);
    servings = selected.servings;
    for (const button of recipeList.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.id === String(selected.id)));
    }
    await renderDetail();
  } catch (error) {
    showMessage(detail, error.message, true);
  }
}

function stepper() {
  const wrap = el('div', '', 'stepper');
  const less = el('button', '−');
  less.type = 'button';
  less.setAttribute('aria-label', 'One serving fewer');
  const input = el('input');
  input.type = 'number';
  input.min = '1';
  input.max = String(MAX_SERVINGS);
  input.value = String(servings);
  input.setAttribute('aria-label', 'Servings');
  const more = el('button', '+');
  more.type = 'button';
  more.setAttribute('aria-label', 'One serving more');
  const change = (value) => {
    servings = Math.min(MAX_SERVINGS, Math.max(1, value));
    renderDetail();
  };
  less.addEventListener('click', () => change(servings - 1));
  more.addEventListener('click', () => change(servings + 1));
  input.addEventListener('change', () => change(Number(input.value) || 1));
  wrap.append(less, input, more);
  return wrap;
}

async function renderDetail() {
  const scaled = await api(`/recipes/${selected.id}/scaled?servings=${servings}`);
  detail.textContent = '';
  if (selected.image_url) {
    const photo = el('img', '', 'recipe-photo');
    photo.src = selected.image_url;
    photo.alt = `A plate of ${selected.name}`;
    detail.appendChild(photo);
  } else {
    const art = el('div', '', 'recipe-art');
    art.innerHTML = dishArt(selected.name, selected.category);
    detail.appendChild(art);
  }
  detail.append(el('h2', selected.name));
  if (selected.category) {
    detail.appendChild(el('p', selected.category, 'tag'));
  }
  const servingsRow = el('div', '', 'row');
  servingsRow.style.alignItems = 'center';
  servingsRow.append(el('span', `Servings (the recipe is written for ${selected.servings})`, 'muted'), stepper());
  detail.appendChild(servingsRow);

  detail.appendChild(el('h3', 'Ingredients'));
  const list = el('ul', '', 'ingredients');
  for (const ingredient of scaled.ingredients) {
    list.appendChild(el('li', describeIngredient(ingredient)));
  }
  if (scaled.ingredients.length === 0) {
    list.appendChild(el('li', 'No ingredients listed yet.'));
  }
  detail.append(list, el('h3', 'Method'), el('p', scaled.instructions || 'No method yet.', 'method'));
  detail.appendChild(actions());
}

function actions() {
  const box = el('div');
  const row = el('div', '', 'row');
  const cook = el('a', 'Start cooking', 'button main-action');
  cook.href = `cook.html?id=${selected.id}&servings=${servings}`;
  const quick = el('button', 'Add to quick list', 'quiet');
  quick.type = 'button';
  quick.addEventListener('click', addToQuickList);
  row.append(cook, quick);
  box.appendChild(row);
  box.appendChild(user === null ? loggedOutPlanHint() : planPicker());
  return box;
}

function loggedOutPlanHint() {
  const hint = el('p', '', 'muted small');
  const link = el('a', 'Log in');
  link.href = 'login.html?next=index.html';
  hint.append(link, ' to add this dish to your week plan.');
  return hint;
}

function planPicker() {
  const form = el('form', '', 'row');
  const wrap = el('div');
  const label = el('label', 'Add to this week on');
  label.htmlFor = 'plan-day';
  const select = el('select');
  select.id = 'plan-day';
  wrap.append(label, select);
  const save = el('button', 'Add to week plan');
  save.type = 'submit';
  const message = el('p', '', 'message');
  form.append(wrap, save);
  api('/me/plan').then((week) => {
    for (const day of week.days) {
      const taken = day.meal === null ? '' : ` (${day.meal.name} planned)`;
      const option = el('option', `${day.weekday} ${day.date.slice(5)}${taken}`);
      option.value = day.date;
      select.appendChild(option);
    }
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    await planDinner(select.value, message, false);
  });
  const box = el('div');
  box.append(form, message);
  return box;
}

async function planDinner(date, message, replace) {
  try {
    await api(`/me/plan/${date}`, { method: 'PUT', body: { recipeId: selected.id, servings, replace } });
    showMessage(message, `Added ${selected.name} for ${servings} on ${date}.`);
  } catch (error) {
    if (error.status !== 409) {
      showMessage(message, error.message, true);
      return;
    }
    const confirmed = await askConfirm({
      title: 'Replace that dinner?',
      text: `Something is already planned for ${date}. Replace it with ${selected.name}?`,
      confirmLabel: 'Replace dinner',
    });
    if (confirmed) {
      await planDinner(date, message, true);
    }
  }
}

function addToQuickList() {
  quickPlan.push({ recipeId: selected.id, name: selected.name, servings });
  renderQuickPlan();
}

function renderQuickPlan() {
  const list = document.getElementById('quick-plan');
  list.textContent = '';
  quickPlan.forEach((meal, index) => {
    const remove = el('button', 'Remove', 'quiet');
    remove.type = 'button';
    remove.style.margin = '0 0 0 auto';
    remove.addEventListener('click', () => {
      quickPlan.splice(index, 1);
      renderQuickPlan();
    });
    const row = el('li');
    row.append(el('span', `${meal.name} for ${meal.servings}`), remove);
    list.appendChild(row);
  });
  document.getElementById('quick-empty').hidden = quickPlan.length > 0;
}

async function makeQuickList() {
  const message = document.getElementById('quick-message');
  const table = document.getElementById('quick-result');
  try {
    const meals = quickPlan.map(({ recipeId, servings: count }) => ({ recipeId, servings: count }));
    const result = await api('/grocery-list', { method: 'POST', body: { meals } });
    const body = table.querySelector('tbody');
    body.textContent = '';
    for (const line of result.items) {
      const row = el('tr');
      const amount = [line.amount, line.unit].filter((part) => part !== null).join(' ') || 'some';
      row.append(el('td', line.item), el('td', amount), el('td', line.recipes.join(', '), 'muted'));
      body.appendChild(row);
    }
    table.hidden = false;
    message.textContent = '';
  } catch (error) {
    table.hidden = true;
    showMessage(message, error.message, true);
  }
}

searchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadRecipes, SEARCH_DELAY_MS);
});
categorySelect.addEventListener('change', loadRecipes);
document.getElementById('make-list').addEventListener('click', makeQuickList);

user = await startPage();
parallax(document.getElementById('hero'));
await loadCategories();
await loadRecipes();
