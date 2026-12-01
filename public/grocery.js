import { describeIngredient } from './format.js';

const planList = document.getElementById('plan');
const planEmpty = document.getElementById('plan-empty');
const addToPlanButton = document.getElementById('add-to-plan');
const makeListButton = document.getElementById('make-list');
const groceryResult = document.getElementById('grocery');
const recipeSelect = document.getElementById('recipe');
const servingsInput = document.getElementById('servings');

const plannedMeals = [];

function renderPlan() {
  planList.textContent = '';
  planEmpty.hidden = plannedMeals.length > 0;
  plannedMeals.forEach((meal, index) => {
    const listItem = document.createElement('li');
    const label = document.createElement('span');
    label.textContent = `${meal.name} (${meal.servings} servings)`;
    const removeButton = document.createElement('button');
    removeButton.className = 'secondary';
    removeButton.textContent = 'Remove';
    removeButton.addEventListener('click', () => {
      plannedMeals.splice(index, 1);
      renderPlan();
    });
    listItem.append(label, removeButton);
    planList.appendChild(listItem);
  });
}

function addSelectedToPlan() {
  const selected = recipeSelect.selectedOptions[0];
  if (!selected) {
    return;
  }
  plannedMeals.push({
    recipeId: Number(selected.value),
    name: selected.textContent,
    servings: Number(servingsInput.value),
  });
  renderPlan();
}

function renderGroceryList(groceryList) {
  groceryResult.className = '';
  groceryResult.textContent = '';
  const heading = document.createElement('h3');
  heading.textContent = `Grocery list for ${groceryList.recipes.length} recipe(s)`;
  const list = document.createElement('ul');
  for (const line of groceryList.items) {
    const listItem = document.createElement('li');
    listItem.textContent = describeIngredient(line);
    list.appendChild(listItem);
  }
  groceryResult.append(heading, list);
}

async function makeGroceryList() {
  if (plannedMeals.length === 0) {
    groceryResult.className = 'error';
    groceryResult.textContent = 'Add at least one meal to the plan first.';
    return;
  }
  const meals = plannedMeals.map(({ recipeId, servings }) => ({ recipeId, servings }));
  const response = await fetch('/grocery-list', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ meals }),
  });
  const body = await response.json();
  if (!response.ok) {
    groceryResult.className = 'error';
    groceryResult.textContent = body.error || 'Could not make the list.';
    return;
  }
  renderGroceryList(body);
}

addToPlanButton.addEventListener('click', addSelectedToPlan);
makeListButton.addEventListener('click', makeGroceryList);
renderPlan();
