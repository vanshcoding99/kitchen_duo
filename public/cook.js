import { api, el, showMessage } from './api.js';
import { describeIngredient } from './format.js';

const recipeSelect = document.getElementById('recipe');
const servingsInput = document.getElementById('servings');
const message = document.getElementById('message');
const guide = document.getElementById('guide');
const stepText = document.getElementById('step');
const previousButton = document.getElementById('previous');
const nextButton = document.getElementById('next');

let steps = [];
let stepIndex = 0;

function renderStep() {
  const total = steps.length;
  if (total === 0) {
    stepText.textContent = 'This recipe has no method yet.';
    previousButton.disabled = true;
    nextButton.disabled = true;
    document.getElementById('progress-text').textContent = '';
    document.getElementById('progress-bar').style.width = '0%';
    return;
  }
  const isLast = stepIndex === total - 1;
  stepText.textContent = steps[stepIndex].text;
  document.getElementById('progress-text').textContent = `Step ${stepIndex + 1} of ${total}`;
  document.getElementById('progress-bar').style.width = `${((stepIndex + 1) / total) * 100}%`;
  previousButton.disabled = stepIndex === 0;
  nextButton.textContent = isLast ? 'Finished' : 'Next step';
  nextButton.disabled = isLast;
}

function renderIngredients(ingredients) {
  const list = document.getElementById('ingredients');
  list.textContent = '';
  ingredients.forEach((ingredient, index) => {
    const id = `ingredient-${index}`;
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.id = id;
    const label = el('label', describeIngredient(ingredient));
    label.htmlFor = id;
    label.style.margin = '0';
    label.style.fontWeight = '400';
    box.addEventListener('change', () => label.classList.toggle('done', box.checked));
    const item = document.createElement('li');
    item.append(box, label);
    list.appendChild(item);
  });
}

async function startCooking() {
  if (!recipeSelect.value) {
    showMessage(message, 'Pick a recipe first.', true);
    return;
  }
  try {
    const servings = encodeURIComponent(servingsInput.value);
    const data = await api(`/recipes/${recipeSelect.value}/cook?servings=${servings}`);
    message.textContent = '';
    document.getElementById('title').textContent = `${data.name} for ${data.servings} servings`;
    renderIngredients(data.ingredients);
    steps = data.steps;
    stepIndex = 0;
    guide.hidden = false;
    renderStep();
  } catch (error) {
    guide.hidden = true;
    showMessage(message, error.message, true);
  }
}

async function loadRecipes() {
  try {
    const recipes = await api('/recipes');
    for (const recipe of recipes) {
      const option = el('option', recipe.name);
      option.value = recipe.id;
      recipeSelect.appendChild(option);
    }
    const wanted = new URLSearchParams(window.location.search).get('id');
    if (wanted) {
      recipeSelect.value = wanted;
    }
  } catch (error) {
    showMessage(message, error.message, true);
  }
}

previousButton.addEventListener('click', () => {
  stepIndex = Math.max(0, stepIndex - 1);
  renderStep();
});
nextButton.addEventListener('click', () => {
  stepIndex = Math.min(steps.length - 1, stepIndex + 1);
  renderStep();
});
document.getElementById('start').addEventListener('click', startCooking);
loadRecipes();
