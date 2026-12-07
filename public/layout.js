import { api, el, getToken, setToken } from './api.js';
import { INGREDIENTS, LOGO, placeArt } from './art.js';
import { celebrateOnSuccess, replayOnChange, revealOnScroll, rippleButtons, stickyHeader, watchStats } from './fx.js';

const LINKS = [
  ['index.html', 'Recipes'],
  ['dashboard.html', 'Dashboard'],
  ['plan.html', 'Plan'],
  ['cook.html', 'Cook'],
  ['community.html', 'Community'],
  ['checklist.html', 'Checklist'],
  ['admin.html', 'Admin'],
];

function currentPage() {
  const file = window.location.pathname.split('/').pop();
  return file === '' ? 'index.html' : file;
}

async function loadUser() {
  if (!getToken()) {
    return null;
  }
  try {
    return await api('/me');
  } catch {
    // The saved login has expired, so forget it.
    setToken(null);
    return null;
  }
}

function accountArea(user) {
  const area = el('div', '', 'account');
  if (user === null) {
    const link = el('a', 'Log in', 'button quiet');
    link.href = `login.html?next=${encodeURIComponent(currentPage())}`;
    link.style.marginTop = '0';
    area.appendChild(link);
    return area;
  }
  const logout = el('button', 'Log out', 'quiet');
  logout.type = 'button';
  logout.addEventListener('click', () => {
    setToken(null);
    window.location.href = 'index.html';
  });
  area.append(el('span', user.email), logout);
  return area;
}

// Draws the shared header and returns the logged-in user, or null.
export async function startPage() {
  const user = await loadUser();
  const header = document.getElementById('site-header');
  const bar = el('div', '', 'header-bar');
  const brand = el('a', '', 'brand');
  brand.href = 'index.html';
  brand.innerHTML = `${LOGO}<span class="wordmark">Kitchen <em>Duo</em></span>`;
  brand.setAttribute('aria-label', 'Kitchen Duo home');
  const nav = el('nav', '', 'site-nav');
  nav.setAttribute('aria-label', 'Main');
  for (const [href, label] of LINKS) {
    const link = el('a', label);
    link.href = href;
    if (href === currentPage()) {
      link.setAttribute('aria-current', 'page');
    }
    nav.appendChild(link);
  }
  bar.append(brand, nav, accountArea(user));
  header.appendChild(bar);
  decorate();
  return user;
}

// A warm footer with a row of bobbing ingredients, shared by every page.
function footer() {
  const foot = el('footer', '', 'site-footer');
  const parade = el('div', '', 'parade');
  parade.setAttribute('aria-hidden', 'true');
  parade.innerHTML = INGREDIENTS.map((art, index) => `<span style="--i:${index}">${art}</span>`).join('');
  const inner = el('div', '', 'footer-inner');
  const brand = el('p', '', 'footer-brand');
  brand.innerHTML = `${LOGO}<span>Kitchen <em>Duo</em></span>`;
  inner.append(brand, el('p', 'Plan it together. Cook it together. Made with a lot of chili and a little code.', 'muted'));
  foot.append(parade, inner);
  return foot;
}

// Illustrations, scroll reveals, counting numbers, ripples and confetti for every page.
function decorate() {
  document.body.classList.add('is-ready');
  if (!document.querySelector('.site-footer')) {
    document.body.appendChild(footer());
  }
  placeArt();
  stickyHeader();
  rippleButtons();
  watchStats();
  for (const message of document.querySelectorAll('#cook-message, #log-message, #signup-message')) {
    celebrateOnSuccess(message);
  }
  replayOnChange(document.getElementById('step'), 'step-in');
  requestAnimationFrame(() => revealOnScroll());
}

// For pages that only make sense logged in: shows a prompt instead of the page body.
export function askToLogIn(container, what) {
  container.textContent = '';
  const panel = el('div', '', 'panel plan login-prompt');
  const art = el('div', '', 'prompt-art');
  art.dataset.art = 'POT';
  panel.append(art, el('h2', 'Log in first'), el('p', `Log in or create an account to ${what}.`, 'muted'));
  const link = el('a', 'Log in or sign up', 'button');
  link.href = `login.html?next=${encodeURIComponent(currentPage())}`;
  panel.appendChild(link);
  container.appendChild(panel);
  placeArt(container);
}

export function weekdayShort(weekday) {
  return weekday.slice(0, 3);
}

function buildDialog(title, text) {
  const dialog = document.createElement('dialog');
  const form = el('form');
  form.method = 'dialog';
  form.append(el('h2', title), el('p', text, 'muted'));
  dialog.appendChild(form);
  return { dialog, form };
}

function dialogButtons(form, confirmLabel) {
  const row = el('div', '', 'row');
  const cancel = el('button', 'Cancel', 'quiet');
  cancel.value = 'cancel';
  const confirm = el('button', confirmLabel, 'main-action');
  confirm.value = 'yes';
  row.append(cancel, confirm);
  form.appendChild(row);
}

// A yes/no question in a modal dialog. Resolves to true only when the person confirms.
export function askConfirm({ title, text, confirmLabel }) {
  const { dialog, form } = buildDialog(title, text);
  dialogButtons(form, confirmLabel);
  document.body.appendChild(dialog);
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => {
      resolve(dialog.returnValue === 'yes');
      dialog.remove();
    });
    dialog.showModal();
  });
}

// Asks for a line of text. Resolves to the text, or null when cancelled.
export function askText({ title, text, label, confirmLabel }) {
  const { dialog, form } = buildDialog(title, text);
  const field = el('input');
  field.id = 'dialog-text';
  field.required = true;
  field.minLength = 3;
  field.maxLength = 200;
  const fieldLabel = el('label', label);
  fieldLabel.htmlFor = field.id;
  form.append(fieldLabel, field);
  dialogButtons(form, confirmLabel);
  form.querySelector('button[value="cancel"]').formNoValidate = true;
  document.body.appendChild(dialog);
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => {
      resolve(dialog.returnValue === 'yes' ? field.value.trim() : null);
      dialog.remove();
    });
    dialog.showModal();
  });
}
