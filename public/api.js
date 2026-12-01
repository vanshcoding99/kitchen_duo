// Small helpers shared by every page: talking to the server and remembering the login.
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
    // Storage can be blocked by the browser; the person just has to log in again next time.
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

// Returns the parsed JSON, or throws an Error whose message is safe to show to the person.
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
    throw new Error(await readError(response));
  }
  return response.json();
}

export function showMessage(element, text, isError = false) {
  element.className = isError ? 'error' : 'ok';
  element.textContent = text;
}

// Builds an element with text, so person-written text is never treated as HTML.
export function el(tag, text = '', className = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) {
    element.className = className;
  }
  return element;
}
