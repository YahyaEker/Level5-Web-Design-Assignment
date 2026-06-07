/**
 * server.js
 * Express server for the Level 5 IT assignment.
 * Serves static files, exposes JSON data endpoints, and handles authentication.
 */

const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

// Parse JSON request bodies (used by login and register routes)
app.use(express.json());

// Serve static assets from the public/ folder (HTML, CSS, JS)
app.use(express.static(path.join(__dirname, 'public')));

/**
 * Reads and parses data.json from disk.
 * @returns {Object} Parsed JSON data
 */
function readData() {
  const raw = fs.readFileSync(DATA_FILE, 'utf-8');
  return JSON.parse(raw);
}

/**
 * Writes updated data back to data.json.
 * @param {Object} data - Full data object to persist
 */
function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

// ---------------------------------------------------------------------------
// API Routes
// ---------------------------------------------------------------------------

/**
 * GET /api/data
 * Returns the full data.json contents (users, navigation, theme).
 * The client uses this to build the navbar and apply themes.
 */
app.get('/api/data', (req, res) => {
  try {
    const data = readData();
    res.json(data);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to read data file.' });
  }
});

/**
 * POST /api/login
 * Verifies username and password against stored users.
 * Body: { username, password }
 */
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({
      success: false,
      message: 'Username and password are required.'
    });
  }

  try {
    const data = readData();
    const user = data.users.find(
      (u) => u.username === username && u.password === password
    );

    if (user) {
      return res.json({
        success: true,
        message: `Welcome back, ${user.username}!`,
        user: { id: user.id, username: user.username, email: user.email }
      });
    }

    return res.status(401).json({
      success: false,
      message: 'Invalid username or password.'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error during login.' });
  }
});

/**
 * POST /api/register
 * Adds a new user after server-side uniqueness checks.
 * Body: { name, surname, username, email, password }
 */
app.post('/api/register', (req, res) => {
  const { name, surname, username, email, password } = req.body;

  if (!name || !surname || !username || !email || !password) {
    return res.status(400).json({
      success: false,
      message: 'All fields are required.'
    });
  }

  try {
    const data = readData();

    const usernameExists = data.users.some((u) => u.username === username);
    const emailExists = data.users.some((u) => u.email === email);

    if (usernameExists) {
      return res.status(409).json({
        success: false,
        message: 'Username already exists.'
      });
    }

    if (emailExists) {
      return res.status(409).json({
        success: false,
        message: 'Email already exists.'
      });
    }

    const newUser = {
      id: data.users.length > 0 ? Math.max(...data.users.map((u) => u.id)) + 1 : 1,
      username,
      email,
      password,
      name,
      surname
    };

    data.users.push(newUser);
    writeData(data);

    res.status(201).json({
      success: true,
      message: 'Registration successful! You can now log in.',
      user: { id: newUser.id, username: newUser.username, email: newUser.email }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error during registration.' });
  }
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
