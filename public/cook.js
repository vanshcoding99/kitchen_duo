import { api, describeIngredient, el, fillRecipeSelect, getToken, showMessage } from './api.js';
import { startPage } from './layout.js';

const recipeSelect = document.getElementById('recipe');
const servingsInput = document.getElementById('servings');
const stepText = document.getElementById('step');
const previousButton = document.getElementById('previous');
const nextButton = document.getElementById('next');
const logForm = document.getElementById('log-form');

let steps = [];
let stepIndex = 0;
let cookingRecipeId = null;

function renderStep() {
  const total = steps.length;
  if (total === 0) {
    stepText.textContent = 'This recipe has no method yet. Cook it your way, then log it below.';
    previousButton.disabled = true;
    nextButton.disabled = true;
    document.getElementById('progress-text').textContent = '';
    logForm.hidden = getToken() === null;
    return;
  }
  const isLast = stepIndex === total - 1;
  stepText.textContent = steps[stepIndex].text;
  document.getElementById('progress-text').textContent = `Step ${stepIndex + 1} of ${total}`;
  document.getElementById('progress-bar').style.width = `${((stepIndex + 1) / total) * 100}%`;
  previousButton.disabled = stepIndex === 0;
  nextButton.disabled = isLast;
  nextButton.textContent = isLast ? 'Last step' : 'Next step';
  logForm.hidden = !isLast || getToken() === null;
}

function renderIngredients(ingredients) {
  const list = document.getElementById('ingredients');
  list.textContent = '';
  ingredients.forEach((ingredient, index) => {
    const box = el('input');
    box.type = 'checkbox';
    box.id = `ingredient-${index}`;
    const label = el('label', describeIngredient(ingredient));
    label.htmlFor = box.id;
    box.addEventListener('change', () => label.classList.toggle('done', box.checked));
    const item = el('li');
    item.append(box, label);
    list.appendChild(item);
  });
}

async function startCooking() {
  const message = document.getElementById('message');
  try {
    const guide = await api(`/recipes/${recipeSelect.value}/cook?servings=${encodeURIComponent(servingsInput.value)}`);
    message.textContent = '';
    cookingRecipeId = Number(recipeSelect.value);
    document.getElementById('title').textContent = `${guide.name} for ${guide.servings}`;
    renderIngredients(guide.ingredients);
    steps = guide.steps;
    stepIndex = 0;
    document.getElementById('guide').hidden = false;
    document.getElementById('log-message').textContent = '';
    renderStep();
  } catch (error) {
    document.getElementById('guide').hidden = true;
    showMessage(message, error.message, true);
  }
}

async function logCook(event) {
  event.preventDefault();
  const message = document.getElementById('log-message');
  try {
    const file = document.getElementById('photo').files[0];
    let photoUrl;
    if (file) {
      const saved = await api('/uploads', { method: 'POST', body: file, headers: { 'Content-Type': file.type }, raw: true });
      photoUrl = saved.url;
    }
    const result = await api('/cooks', { method: 'POST', body: { recipeId: cookingRecipeId, photoUrl } });
    const bonus = result.challengeBonus > 0 ? ` and ${result.challengeBonus} challenge bonus points` : '';
    showMessage(message, `Logged. You earned ${result.pointsEarned} points${bonus}. Total: ${result.totalPoints}.`);
    logForm.querySelector('button').disabled = true;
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
logForm.addEventListener('submit', logCook);

await startPage();
fillRecipeSelect(recipeSelect, await api('/recipes'));
const params = new URLSearchParams(window.location.search);
if (params.get('id')) {
  recipeSelect.value = params.get('id');
  servingsInput.value = params.get('servings') || servingsInput.value;
  await startCooking();
}
