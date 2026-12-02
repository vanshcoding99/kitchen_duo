import { api, el, fillRecipeSelect, showMessage } from './api.js';
import { askText, startPage } from './layout.js';

let historyPage = 1;
let user = null;

async function renderBoard() {
  const entries = await api('/leaderboard');
  const body = document.querySelector('#board tbody');
  body.textContent = '';
  for (const entry of entries) {
    const row = el('tr');
    row.append(el('td', String(entry.rank)), el('td', entry.name), el('td', String(entry.cooks), 'number'));
    row.appendChild(el('td', String(entry.points), 'number'));
    body.appendChild(row);
  }
  document.getElementById('board-empty').hidden = entries.length > 0;
}

async function reportPhoto(photo) {
  const reason = await askText({
    title: 'Report this photo?',
    text: 'An admin will look at it and can hide it from everyone.',
    label: 'What is wrong with it?',
    confirmLabel: 'Send report',
  });
  if (reason === null) {
    return;
  }
  const message = document.getElementById('feed-message');
  try {
    await api(`/cooks/${photo.id}/report`, { method: 'POST', body: { reason } });
    showMessage(message, 'Thanks. An admin will review the photo.');
  } catch (error) {
    showMessage(message, error.message, true);
  }
}

async function renderFeed() {
  const photos = await api('/cooks/recent');
  const feed = document.getElementById('feed');
  feed.textContent = '';
  for (const photo of photos) {
    const figure = el('figure');
    const image = el('img');
    image.src = photo.photoUrl;
    image.alt = `${photo.recipe} cooked by ${photo.name}`;
    image.loading = 'lazy';
    const caption = el('figcaption');
    caption.append(el('strong', photo.recipe), el('br'), el('span', photo.name, 'muted'));
    if (user !== null) {
      const report = el('button', 'Report', 'quiet');
      report.type = 'button';
      report.addEventListener('click', () => reportPhoto(photo));
      caption.append(el('br'), report);
    }
    figure.append(image, caption);
    feed.appendChild(figure);
  }
  document.getElementById('feed-empty').hidden = photos.length > 0;
}

function renderChallenge(challenge) {
  document.getElementById('challenge-title').textContent = challenge.title;
  document.getElementById('challenge-bar').style.width = `${Math.min(100, (challenge.progress / challenge.target) * 100)}%`;
  const bonus = challenge.bonusAwarded ? ' Bonus earned.' : ` Finish it for ${challenge.bonusPoints} bonus points.`;
  document.getElementById('challenge-text').textContent = `${challenge.progress} of ${challenge.target}.${bonus}`;
}

async function renderHistory() {
  const history = await api(`/me/points/history?page=${historyPage}`);
  const body = document.querySelector('#history tbody');
  body.textContent = '';
  for (const entry of history.entries) {
    const row = el('tr');
    const when = new Date(entry.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    row.append(el('td', when, 'muted'), el('td', entry.label), el('td', `+${entry.points}`, 'number'));
    body.appendChild(row);
  }
  document.getElementById('history-empty').hidden = history.totalEntries > 0;
  document.getElementById('history-page').textContent =
    history.totalPages > 1 ? `Page ${history.page} of ${history.totalPages}` : '';
  document.getElementById('history-pager').hidden = history.totalPages <= 1;
  document.getElementById('history-newer').disabled = historyPage <= 1;
  document.getElementById('history-older').disabled = historyPage >= history.totalPages;
}

async function renderMe() {
  const [points, streak, challenge] = await Promise.all([
    api('/me/points'),
    api('/me/streak'),
    api('/challenges/current'),
  ]);
  document.getElementById('points').textContent = String(points.totalPoints);
  const next = points.level.nextLevel === null ? 'top level' : `${points.level.pointsToNext} to ${points.level.nextLevel}`;
  document.getElementById('level').textContent = `points, ${points.level.name} (${next})`;
  document.getElementById('streak').textContent = String(streak.current);
  document.getElementById('longest').textContent = `day streak, best ${streak.longest}`;
  renderChallenge(challenge);
  await renderHistory();
}

async function logCook(event) {
  event.preventDefault();
  const message = document.getElementById('cook-message');
  try {
    const file = document.getElementById('photo').files[0];
    let photoUrl;
    if (file) {
      const saved = await api('/uploads', { method: 'POST', body: file, headers: { 'Content-Type': file.type }, raw: true });
      photoUrl = saved.url;
    }
    const result = await api('/cooks', {
      method: 'POST',
      body: { recipeId: Number(document.getElementById('recipe').value), photoUrl },
    });
    const bonus = result.challengeBonus > 0 ? `, plus a ${result.challengeBonus} point challenge bonus` : '';
    showMessage(message, `Logged. ${result.pointsEarned} points${bonus}.`);
    event.target.reset();
    historyPage = 1;
    await Promise.all([renderMe(), renderBoard(), renderFeed()]);
  } catch (error) {
    showMessage(message, error.message, true);
  }
}

document.getElementById('cook-form').addEventListener('submit', logCook);
document.getElementById('history-newer').addEventListener('click', () => {
  historyPage -= 1;
  renderHistory();
});
document.getElementById('history-older').addEventListener('click', () => {
  historyPage += 1;
  renderHistory();
});

user = await startPage();
document.getElementById('me').hidden = user === null;
document.getElementById('logged-out').hidden = user !== null;
if (user !== null) {
  fillRecipeSelect(document.getElementById('recipe'), await api('/recipes'));
  await renderMe();
}
await Promise.all([renderBoard(), renderFeed()]);
