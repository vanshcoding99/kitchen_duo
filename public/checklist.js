import { api, el, showMessage } from './api.js';

const POLL_MS = 4000;
const message = document.getElementById('message');
const listBox = document.getElementById('list-box');
const list = document.getElementById('list');

let currentCode = null;
let pollTimer = null;

function renderItem(item) {
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.id = `item-${item.id}`;
  box.checked = item.checked;
  const label = el('label', item.text, item.checked ? 'done' : '');
  label.htmlFor = box.id;
  label.style.margin = '0';
  label.style.fontWeight = '400';
  box.addEventListener('change', async () => {
    try {
      await api(`/checklists/${currentCode}/items/${item.id}`, { method: 'PATCH', body: { checked: box.checked } });
      label.classList.toggle('done', box.checked);
    } catch (error) {
      box.checked = !box.checked;
      showMessage(message, error.message, true);
    }
  });
  const row = document.createElement('li');
  row.append(box, label);
  return row;
}

function renderList(data) {
  document.getElementById('list-title').textContent = data.title;
  document.getElementById('list-code').textContent = data.code;
  list.textContent = '';
  for (const item of data.items) {
    list.appendChild(renderItem(item));
  }
}

async function loadList() {
  try {
    renderList(await api(`/checklists/${currentCode}`));
    message.textContent = '';
  } catch (error) {
    showMessage(message, error.message, true);
  }
}

function openList(code) {
  currentCode = code.trim().toLowerCase();
  listBox.hidden = false;
  clearInterval(pollTimer);
  loadList();
  pollTimer = setInterval(loadList, POLL_MS);
  window.history.replaceState(null, '', `?code=${currentCode}`);
}

async function createList(event) {
  event.preventDefault();
  const items = document.getElementById('items').value.split('\n').map((line) => line.trim()).filter(Boolean);
  try {
    const created = await api('/checklists', {
      method: 'POST',
      body: { title: document.getElementById('title').value, items },
    });
    openList(created.code);
  } catch (error) {
    showMessage(message, error.message, true);
  }
}

async function addItem(event) {
  event.preventDefault();
  const input = document.getElementById('new-item');
  try {
    await api(`/checklists/${currentCode}/items`, { method: 'POST', body: { text: input.value } });
    input.value = '';
    await loadList();
  } catch (error) {
    showMessage(message, error.message, true);
  }
}

document.getElementById('create-form').addEventListener('submit', createList);
document.getElementById('add-form').addEventListener('submit', addItem);
document.getElementById('open').addEventListener('click', () => openList(document.getElementById('code').value));

const codeFromLink = new URLSearchParams(window.location.search).get('code');
if (codeFromLink) {
  openList(codeFromLink);
}
