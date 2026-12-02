import { api, setToken, showMessage } from './api.js';
import { startPage } from './layout.js';

// Only send people on to one of our own pages, never to a link someone else crafted.
function nextPage() {
  const next = new URLSearchParams(window.location.search).get('next');
  return next && /^[a-z]+\.html$/.test(next) ? next : 'dashboard.html';
}

async function logIn(email, password) {
  const session = await api('/login', { method: 'POST', body: { email, password } });
  setToken(session.token);
  window.location.href = nextPage();
}

document.getElementById('login-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  try {
    await logIn(document.getElementById('login-email').value, document.getElementById('login-password').value);
  } catch (error) {
    showMessage(document.getElementById('login-message'), error.message, true);
  }
});

document.getElementById('signup-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const email = document.getElementById('signup-email').value;
  const password = document.getElementById('signup-password').value;
  const inviteCode = document.getElementById('signup-code').value;
  try {
    await api('/register', { method: 'POST', body: { email, password, inviteCode } });
    await logIn(email, password);
  } catch (error) {
    showMessage(document.getElementById('signup-message'), error.message, true);
  }
});

startPage();
