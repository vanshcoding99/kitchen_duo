// Helpers shared by every page: talking to the server, remembering the login, building elements.
const TOKEN_KEY = 'kitchenDuoToken';

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Storage can be blocked by the browser; the person just logs in again next time.
  }
}

async function readError(response) {
  try {
    const body = await response.json();
    return body.error || 'Something went wrong.';
  } catch {
    return 'Something went wrong.';
  }
}

// Returns the parsed JSON (or null for an empty reply). Throws an Error whose message is safe to
// show, with the HTTP status attached so a page can react to 401 or 409.
export async function api(path, { method = 'GET', body, headers = {}, raw = false } = {}) {
  const requestHeaders = { ...headers };
  const token = getToken();
  if (token && !requestHeaders.Authorization) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }
  let payload;
  if (raw) {
    payload = body;
  } else if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const response = await fetch(path, { method, headers: requestHeaders, body: payload });
  if (!response.ok) {
    const error = new Error(await readError(response));
    error.status = response.status;
    throw error;
  }
  return response.status === 204 ? null : response.json();
}

export function showMessage(element, text, isError = false) {
  element.className = isError ? 'message error' : 'message ok';
  element.textContent = text;
}

// Builds an element with text, so text people typed is never treated as HTML.
export function el(tag, text = '', className = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) {
    element.className = className;
  }
  return element;
}

export function describeIngredient({ amount, unit, item }) {
  return [amount, unit, item]
    .filter((part) => part !== null && part !== undefined && part !== '')
    .join(' ');
}

export function fillRecipeSelect(select, recipes) {
  select.textContent = '';
  for (const recipe of recipes) {
    const option = el('option', recipe.name);
    option.value = recipe.id;
    select.appendChild(option);
  }
}
