/**
 * app.js
 * Client-side JavaScript for DOM manipulation, validation, and API calls.
 * Fetches data from data.json via the Express API and drives the UI.
 */

// Cached copy of data.json loaded on page init
let appData = null;

// Email validation regex (standard RFC-inspired pattern)
const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

// ---------------------------------------------------------------------------
// Data fetching
// ---------------------------------------------------------------------------

/**
 * Fetches the full data.json payload from the server.
 * @returns {Promise<Object>} Parsed JSON data
 */
async function fetchAppData() {
  const response = await fetch('/api/data');
  if (!response.ok) {
    throw new Error('Failed to load application data.');
  }
  return response.json();
}

// ---------------------------------------------------------------------------
// Dynamic Navigation (Requirement 5)
// ---------------------------------------------------------------------------

/**
 * Builds the navbar menu dynamically from the navigation array in data.json.
 * Uses DOM methods: createElement, appendChild, etc.
 * @param {Array} navigationItems - Array of { label, link } objects
 */
function buildNavigation(navigationItems) {
  const navContainer = document.getElementById('main-nav');

  // Clear any existing content
  navContainer.innerHTML = '';

  const ul = document.createElement('ul');

  navigationItems.forEach((item) => {
    const li = document.createElement('li');
    const anchor = document.createElement('a');

    anchor.textContent = item.label;
    anchor.setAttribute('href', item.link);

    li.appendChild(anchor);
    ul.appendChild(li);
  });

  navContainer.appendChild(ul);
}

// ---------------------------------------------------------------------------
// Dynamic CSS Themes (Requirement 6)
// ---------------------------------------------------------------------------

/**
 * Applies theme colours from data.json to CSS custom properties on :root.
 * This changes the colour scheme without reloading the page.
 * @param {Object} theme - Theme object with colour keys from data.json
 */
function applyTheme(theme) {
  const root = document.documentElement;

  // Map data.json keys to CSS variable names defined in style.css
  const themeMap = {
    primary: '--primary-color',
    secondary: '--secondary-color',
    background: '--bg-color',
    text: '--text-color',
    surface: '--surface-color',
    error: '--error-color',
    success: '--success-color'
  };

  Object.entries(themeMap).forEach(([jsonKey, cssVar]) => {
    if (theme[jsonKey]) {
      root.style.setProperty(cssVar, theme[jsonKey]);
    }
  });
}

// ---------------------------------------------------------------------------
// Form helpers
// ---------------------------------------------------------------------------

/**
 * Displays an inline validation error for a form field.
 * @param {string} fieldId - Input element id prefix (e.g. 'reg-name')
 * @param {string} message - Error message to show (empty clears the error)
 */
function setFieldError(fieldId, message) {
  const input = document.getElementById(fieldId);
  const errorSpan = document.getElementById(`${fieldId}-error`);

  if (message) {
    input.classList.add('invalid');
    errorSpan.textContent = message;
  } else {
    input.classList.remove('invalid');
    errorSpan.textContent = '';
  }
}

/**
 * Shows a status message below a form (success or error).
 * @param {string} elementId - Status paragraph id
 * @param {string} message - Message text
 * @param {boolean} isSuccess - True for success styling, false for error
 */
function setStatusMessage(elementId, message, isSuccess) {
  const el = document.getElementById(elementId);
  el.textContent = message;
  el.className = 'status-msg';
  if (message) {
    el.classList.add(isSuccess ? 'success' : 'error');
  }
}

/**
 * Clears all registration form validation errors.
 */
function clearRegisterErrors() {
  ['reg-name', 'reg-surname', 'reg-username', 'reg-email', 'reg-password'].forEach(
    (id) => setFieldError(id, '')
  );
  setStatusMessage('register-status', '', true);
}

// ---------------------------------------------------------------------------
// Registration Validation (Requirement 3)
// ---------------------------------------------------------------------------

/**
 * Validates the registration form on the client side.
 * Checks required fields, email format, and uniqueness against local JSON data.
 * @returns {boolean} True if all validations pass
 */
function validateRegistrationForm() {
  clearRegisterErrors();

  const name = document.getElementById('reg-name').value.trim();
  const surname = document.getElementById('reg-surname').value.trim();
  const username = document.getElementById('reg-username').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-password').value;

  let isValid = true;

  // Name must not be empty
  if (!name) {
    setFieldError('reg-name', 'Name is required.');
    isValid = false;
  }

  // Surname must not be empty
  if (!surname) {
    setFieldError('reg-surname', 'Surname is required.');
    isValid = false;
  }

  // Username required
  if (!username) {
    setFieldError('reg-username', 'Username is required.');
    isValid = false;
  }

  // Email format validation using regex
  if (!email) {
    setFieldError('reg-email', 'Email is required.');
    isValid = false;
  } else if (!EMAIL_REGEX.test(email)) {
    setFieldError('reg-email', 'Please enter a valid email address.');
    isValid = false;
  }

  // Password required
  if (!password) {
    setFieldError('reg-password', 'Password is required.');
    isValid = false;
  }

  // Mock unique constraint: check against users in data.json (client-side)
  if (appData && appData.users) {
    const usernameTaken = appData.users.some((u) => u.username === username);
    const emailTaken = appData.users.some((u) => u.email === email);

    if (username && usernameTaken) {
      setFieldError('reg-username', 'This username is already taken.');
      isValid = false;
    }

    if (email && EMAIL_REGEX.test(email) && emailTaken) {
      setFieldError('reg-email', 'This email is already registered.');
      isValid = false;
    }
  }

  return isValid;
}

/**
 * Handles registration form submission.
 * Validates client-side, then POSTs to the server to persist the new user.
 */
async function handleRegisterSubmit(event) {
  event.preventDefault();

  if (!validateRegistrationForm()) {
    setStatusMessage('register-status', 'Please fix the errors above.', false);
    return;
  }

  const payload = {
    name: document.getElementById('reg-name').value.trim(),
    surname: document.getElementById('reg-surname').value.trim(),
    username: document.getElementById('reg-username').value.trim(),
    email: document.getElementById('reg-email').value.trim(),
    password: document.getElementById('reg-password').value
  };

  try {
    const response = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const result = await response.json();

    if (result.success) {
      setStatusMessage('register-status', result.message, true);
      document.getElementById('register-form').reset();

      // Refresh local data so uniqueness checks include the new user
      appData = await fetchAppData();
    } else {
      setStatusMessage('register-status', result.message, false);

      // Map server-side uniqueness errors back to fields
      if (result.message.includes('Username')) {
        setFieldError('reg-username', result.message);
      }
      if (result.message.includes('Email')) {
        setFieldError('reg-email', result.message);
      }
    }
  } catch (error) {
    setStatusMessage('register-status', 'Network error. Please try again.', false);
  }
}

// ---------------------------------------------------------------------------
// Authentication (Requirement 4)
// ---------------------------------------------------------------------------

/**
 * Basic client-side check before sending login request to the server.
 * @returns {boolean} True if username and password are provided
 */
function validateLoginForm() {
  setFieldError('login-username', '');
  setFieldError('login-password', '');
  setStatusMessage('login-status', '', true);

  const username = document.getElementById('login-username').value.trim();
  const password = document.getElementById('login-password').value;

  let isValid = true;

  if (!username) {
    setFieldError('login-username', 'Username is required.');
    isValid = false;
  }

  if (!password) {
    setFieldError('login-password', 'Password is required.');
    isValid = false;
  }

  return isValid;
}

/**
 * Handles login form submission.
 * Sends credentials to Express; displays dynamic success/error messages.
 */
async function handleLoginSubmit(event) {
  event.preventDefault();

  if (!validateLoginForm()) {
    setStatusMessage('login-status', 'Please fill in all fields.', false);
    return;
  }

  const payload = {
    username: document.getElementById('login-username').value.trim(),
    password: document.getElementById('login-password').value
  };

  try {
    const response = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const result = await response.json();

    if (result.success) {
      setStatusMessage('login-status', result.message, true);
      document.getElementById('login-form').reset();
    } else {
      setStatusMessage('login-status', result.message, false);
    }
  } catch (error) {
    setStatusMessage('login-status', 'Network error. Please try again.', false);
  }
}

// ---------------------------------------------------------------------------
// Event binding & initialisation
// ---------------------------------------------------------------------------

/**
 * Attaches event listeners and bootstraps the application on DOM ready.
 */
function initApp() {
  document
    .getElementById('register-form')
    .addEventListener('submit', handleRegisterSubmit);

  document
    .getElementById('login-form')
    .addEventListener('submit', handleLoginSubmit);
}

/**
 * Main entry point: load data, build UI, apply theme.
 */
async function bootstrap() {
  try {
    appData = await fetchAppData();

    // Build dynamic navigation from data.json
    buildNavigation(appData.navigation);

    // Apply dynamic theme colours from data.json
    applyTheme(appData.theme);

    initApp();
  } catch (error) {
    console.error('Application failed to initialise:', error);
    document.body.insertAdjacentHTML(
      'afterbegin',
      '<p style="color:red;text-align:center;padding:1rem;">Failed to load application data.</p>'
    );
  }
}

// Run when the DOM is fully loaded
document.addEventListener('DOMContentLoaded', bootstrap);
