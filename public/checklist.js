import { api, el, showMessage } from './api.js';
import { startPage } from './layout.js';

const POLL_MS = 4000;
const message = document.getElementById('message');
const list = document.getElementById('list');

let currentCode = null;
let pollTimer = null;

function renderItem(item) {
  const box = el('input');
  box.type = 'checkbox';
  box.id = `item-${item.id}`;
  box.checked = item.checked;
  const label = el('label', item.text, item.checked ? 'done' : '');
  label.htmlFor = box.id;
  box.addEventListener('change', async () => {
    try {
      await api(`/checklists/${currentCode}/items/${item.id}`, { method: 'PATCH', body: { checked: box.checked } });
      label.classList.toggle('done', box.checked);
    } catch (error) {
      box.checked = !box.checked;
      showMessage(message, error.message, true);
    }
  });
  const row = el('li');
  row.append(box, label);
  return row;
}

async function loadList() {
  try {
    const data = await api(`/checklists/${currentCode}`);
    document.getElementById('list-title').textContent = data.title;
    document.getElementById('list-code').textContent = data.code;
    list.textContent = '';
    for (const item of data.items) {
      list.appendChild(renderItem(item));
    }
    message.textContent = '';
  } catch (error) {
    showMessage(message, error.message, true);
  }
}

function openList(code) {
  currentCode = code.trim().toLowerCase();
  document.getElementById('list-box').hidden = false;
  clearInterval(pollTimer);
  loadList();
  pollTimer = setInterval(loadList, POLL_MS);
  window.history.replaceState(null, '', `?code=${encodeURIComponent(currentCode)}`);
}

document.getElementById('create-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const items = document.getElementById('items').value.split('\n').map((line) => line.trim()).filter(Boolean);
  try {
    const created = await api('/checklists', {
      method: 'POST',
      body: { title: document.getElementById('title').value, items },
    });
    event.target.reset();
    openList(created.code);
  } catch (error) {
    showMessage(message, error.status === 401 ? 'Log in first to start a list.' : error.message, true);
  }
});

document.getElementById('open-form').addEventListener('submit', (event) => {
  event.preventDefault();
  openList(document.getElementById('code').value);
});

document.getElementById('add-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const input = document.getElementById('new-item');
  try {
    await api(`/checklists/${currentCode}/items`, { method: 'POST', body: { text: input.value } });
    input.value = '';
    await loadList();
  } catch (error) {
    showMessage(message, error.message, true);
  }
});

await startPage();
const codeFromLink = new URLSearchParams(window.location.search).get('code');
if (codeFromLink) {
  openList(codeFromLink);
}
