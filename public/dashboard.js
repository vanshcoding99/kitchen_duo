import { api, el, showMessage } from './api.js';
import { askToLogIn, startPage, weekdayShort } from './layout.js';

let summary = null;

function renderStats() {
  document.getElementById('planned').textContent = `${summary.plannedDinners} of 7`;
  document.getElementById('cooks').textContent = String(summary.cooksThisWeek);
  document.getElementById('points-line').textContent = `cooks this week, ${summary.pointsThisWeek} points`;
  document.getElementById('streak').textContent = String(summary.streak.current);
  document.getElementById('streak-line').textContent =
    `day cooking streak (best ${summary.streak.longest})`;
}

function renderDay(day) {
  const box = document.getElementById('day-detail');
  box.textContent = '';
  box.appendChild(el('h3', `${day.weekday} ${day.date}`));
  if (day.meal === null) {
    box.appendChild(el('p', 'No dinner planned yet.', 'muted'));
    const plan = el('a', 'Plan a dinner', 'button');
    plan.href = 'plan.html';
    box.appendChild(plan);
    return;
  }
  box.appendChild(el('p', `${day.meal.name} for ${day.meal.servings}`));
  const cook = el('a', 'Start cooking', 'button main-action');
  cook.href = `cook.html?id=${day.meal.recipeId}&servings=${day.meal.servings}`;
  box.appendChild(cook);
}

function renderWeek() {
  const week = document.getElementById('week');
  week.textContent = '';
  for (const day of summary.days) {
    const tile = el('button', '', 'day');
    tile.type = 'button';
    tile.classList.toggle('has-dinner', day.meal !== null);
    tile.classList.toggle('today', day.date === summary.today);
    tile.setAttribute('aria-pressed', String(day.date === summary.today));
    tile.append(
      el('span', weekdayShort(day.weekday), 'weekday'),
      el('span', String(Number(day.date.slice(8))), 'date'),
      el('span', day.meal === null ? 'Nothing planned' : day.meal.name, day.meal === null ? 'dinner muted' : 'dinner')
    );
    tile.addEventListener('click', () => {
      for (const other of week.children) {
        other.setAttribute('aria-pressed', 'false');
      }
      tile.setAttribute('aria-pressed', 'true');
      renderDay(day);
    });
    week.appendChild(tile);
  }
  renderDay(summary.days.find((day) => day.date === summary.today) || summary.days[0]);
}

function renderChallenge() {
  const { challenge } = summary;
  document.getElementById('challenge-title').textContent = challenge.title;
  document.getElementById('challenge-bar').style.width = `${Math.min(100, (challenge.progress / challenge.target) * 100)}%`;
  const bonus = challenge.bonusAwarded ? ' Bonus points earned.' : ` Finish it for ${challenge.bonusPoints} bonus points.`;
  document.getElementById('challenge-text').textContent = `${challenge.progress} of ${challenge.target}.${bonus}`;
}

async function renderKitchen() {
  const kitchen = await api('/me/household');
  document.getElementById('invite-code').textContent = kitchen.inviteCode;
  const members = document.getElementById('members');
  members.textContent = '';
  for (const email of kitchen.members) {
    members.appendChild(el('li', email));
  }
}

async function refresh() {
  summary = await api('/me/summary');
  document.getElementById('kitchen-line').textContent =
    `${summary.kitchen.name}, ${summary.kitchen.members === 1 ? 'just you so far' : `${summary.kitchen.members} people`}. Week of ${summary.weekStarts}.`;
  renderStats();
  renderWeek();
  renderChallenge();
  await renderKitchen();
}

document.getElementById('join-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const message = document.getElementById('join-message');
  try {
    const kitchen = await api('/me/household/join', {
      method: 'POST',
      body: { inviteCode: document.getElementById('join-code').value },
    });
    showMessage(message, `You are now in ${kitchen.name}.`);
    await refresh();
  } catch (error) {
    showMessage(message, error.message, true);
  }
});

const user = await startPage();
if (user === null) {
  askToLogIn(document.getElementById('page'), 'see your week');
} else {
  document.getElementById('greeting').textContent = `Hi, ${user.email.split('@')[0]}`;
  await refresh();
}
