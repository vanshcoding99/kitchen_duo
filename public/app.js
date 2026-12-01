const recipeSelect = document.getElementById('recipe');
const searchInput = document.getElementById('search');
const servingsInput = document.getElementById('servings');
const showButton = document.getElementById('go');
const result = document.getElementById('result');

let allRecipes = [];

function describeIngredient({ amount, unit, item }) {
  return [amount, unit, item]
    .filter((part) => part !== null && part !== undefined && part !== '')
    .join(' ');
}

function showError(message) {
  result.className = 'error';
  result.textContent = message;
}

async function readError(response) {
  try {
    const body = await response.json();
    return body.error || 'Something went wrong.';
  } catch {
    return 'Something went wrong.';
  }
}

function fillDropdown(recipes) {
  recipeSelect.textContent = '';
  for (const recipe of recipes) {
    const option = document.createElement('option');
    option.value = recipe.id;
    option.textContent = recipe.name;
    recipeSelect.appendChild(option);
  }
}

async function loadRecipes() {
  const response = await fetch('/recipes');
  if (!response.ok) {
    showError('Could not load recipes. Try refreshing the page.');
    return;
  }
  allRecipes = await response.json();
  fillDropdown(allRecipes);
}

function filterRecipes() {
  const query = searchInput.value.trim().toLowerCase();
  fillDropdown(allRecipes.filter((recipe) => recipe.name.toLowerCase().includes(query)));
}

function renderScaledRecipe(recipe) {
  result.className = '';
  result.textContent = '';

  const title = document.createElement('h2');
  title.textContent = `${recipe.name} for ${recipe.servings} servings`;
  result.appendChild(title);

  const list = document.createElement('ul');
  for (const ingredient of recipe.ingredients) {
    const listItem = document.createElement('li');
    listItem.textContent = describeIngredient(ingredient);
    list.appendChild(listItem);
  }
  result.appendChild(list);

  const methodHeading = document.createElement('h3');
  methodHeading.textContent = 'Method';
  result.appendChild(methodHeading);

  const steps = document.createElement('p');
  steps.className = 'steps';
  steps.textContent = recipe.instructions || 'No instructions yet.';
  result.appendChild(steps);
}

async function showScaledRecipe() {
  if (!recipeSelect.value) {
    showError('Pick a recipe first.');
    return;
  }
  result.className = '';
  result.textContent = 'Loading...';

  const url = `/recipes/${recipeSelect.value}/scaled?servings=${encodeURIComponent(servingsInput.value)}`;
  const response = await fetch(url);
  if (!response.ok) {
    showError(await readError(response));
    return;
  }
  renderScaledRecipe(await response.json());
}

searchInput.addEventListener('input', filterRecipes);
showButton.addEventListener('click', showScaledRecipe);
loadRecipes();
