import { api, el, getToken, setToken, showMessage } from './api.js';

const loginBox = document.getElementById('login-box');
const meBox = document.getElementById('me');
const loginMessage = document.getElementById('login-message');
const cookMessage = document.getElementById('cook-message');

function credentials() {
  return {
    email: document.getElementById('email').value,
    password: document.getElementById('password').value,
  };
}

async function signIn() {
  const session = await api('/login', { method: 'POST', body: credentials() });
  setToken(session.token);
}

async function handleLogin(event) {
  event.preventDefault();
  try {
    await signIn();
    loginMessage.textContent = '';
    await refresh();
  } catch (error) {
    showMessage(loginMessage, error.message, true);
  }
}

async function handleRegister() {
  try {
    await api('/register', { method: 'POST', body: credentials() });
    await signIn();
    loginMessage.textContent = '';
    await refresh();
  } catch (error) {
    showMessage(loginMessage, error.message, true);
  }
}

function logout() {
  setToken(null);
  refresh();
}

async function renderBoard() {
  const entries = await api('/leaderboard');
  const body = document.querySelector('#board tbody');
  body.textContent = '';
  for (const entry of entries) {
    const row = el('tr');
    row.append(el('td', `#${entry.rank}`), el('td', entry.name), el('td', `${entry.cooks} cooks`), el('td', `${entry.points} pts`));
    body.appendChild(row);
  }
  document.getElementById('board-empty').hidden = entries.length > 0;
}

function renderChallenge(challenge) {
  document.getElementById('challenge-title').textContent = challenge.title;
  const percent = Math.min(100, (challenge.progress / challenge.target) * 100);
  document.getElementById('challenge-bar').style.width = `${percent}%`;
  const suffix = challenge.completed ? ' Complete!' : '';
  document.getElementById('challenge-text').textContent = `${challenge.progress} of ${challenge.target}.${suffix}`;
}

async function renderMe() {
  const [points, streak, challenge] = await Promise.all([
    api('/me/points'),
    api('/me/streak'),
    api('/challenges/current'),
  ]);
  document.getElementById('points').textContent = String(points.totalPoints);
  document.getElementById('level').textContent = points.level.name;
  document.getElementById('streak').textContent = `${streak.current} ${streak.current === 1 ? 'day' : 'days'}`;
  document.getElementById('longest').textContent = `Best: ${streak.longest}`;
  renderChallenge(challenge);
}

async function loadRecipeOptions() {
  const select = document.getElementById('recipe');
  if (select.options.length > 0) {
    return;
  }
  for (const recipe of await api('/recipes')) {
    const option = el('option', recipe.name);
    option.value = recipe.id;
    select.appendChild(option);
  }
}

async function uploadPhoto(file) {
  if (!file) {
    return undefined;
  }
  const saved = await api('/uploads', { method: 'POST', body: file, headers: { 'Content-Type': file.type }, raw: true });
  return saved.url;
}

async function logCook(event) {
  event.preventDefault();
  try {
    const photoUrl = await uploadPhoto(document.getElementById('photo').files[0]);
    const result = await api('/cooks', {
      method: 'POST',
      body: { recipeId: Number(document.getElementById('recipe').value), photoUrl },
    });
    showMessage(cookMessage, `Nice! You earned ${result.pointsEarned} points.`);
    event.target.reset();
    await Promise.all([renderMe(), renderBoard()]);
  } catch (error) {
    showMessage(cookMessage, error.message, true);
  }
}

async function refresh() {
  const loggedIn = Boolean(getToken());
  loginBox.hidden = loggedIn;
  meBox.hidden = !loggedIn;
  try {
    if (loggedIn) {
      await Promise.all([renderMe(), loadRecipeOptions()]);
    }
  } catch {
    // The saved login has expired or is no longer valid, so ask the person to log in again.
    setToken(null);
    loginBox.hidden = false;
    meBox.hidden = true;
  }
  await renderBoard();
}

document.getElementById('login-form').addEventListener('submit', handleLogin);
document.getElementById('register').addEventListener('click', handleRegister);
document.getElementById('logout').addEventListener('click', logout);
document.getElementById('cook-form').addEventListener('submit', logCook);
refresh();
