const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { requestLogger, errorLogger } = require('./middleware/logger');
const { authenticateToken, generateToken } = require('./middleware/auth');
const { validateUser, validatePartialUser } = require('./middleware/validation');

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Body Parsing ────────────────────────────────────────────────────────────
app.use(express.json());

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(requestLogger);

// ─── In-Memory Data Store ─────────────────────────────────────────────────────
let users = [
  {
    id: '1',
    name: 'Alice Johnson',
    email: 'alice@example.com',
    age: 28,
    role: 'admin',
    createdAt: new Date('2024-01-15').toISOString(),
  },
  {
    id: '2',
    name: 'Bob Smith',
    email: 'bob@example.com',
    age: 34,
    role: 'user',
    createdAt: new Date('2024-02-20').toISOString(),
  },
  {
    id: '3',
    name: 'Carol White',
    email: 'carol@example.com',
    age: 22,
    role: 'user',
    createdAt: new Date('2024-03-10').toISOString(),
  },
];

// ─── Auth Route (Public) ──────────────────────────────────────────────────────

/**
 * POST /auth/token
 * Returns a JWT for testing protected routes.
 * Body: { "username": "admin", "password": "secret" }
 */
app.post('/auth/token', (req, res) => {
  const { username, password } = req.body;

  // Simple credential check for demo purposes
  if (username === 'admin' && password === 'secret') {
    const token = generateToken({ username });
    return res.status(200).json({ token });
  }

  return res.status(401).json({ error: 'Invalid credentials.' });
});

// ─── Health Check (Public) ────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── User Routes (Protected) ──────────────────────────────────────────────────

/**
 * GET /users
 * Returns all users. Supports ?role= and ?search= query params.
 */
app.get('/users', authenticateToken, (req, res) => {
  let result = [...users];

  // Filter by role
  if (req.query.role) {
    result = result.filter(u => u.role === req.query.role);
  }

  // Search by name or email (case-insensitive)
  if (req.query.search) {
    const term = req.query.search.toLowerCase();
    result = result.filter(
      u => u.name.toLowerCase().includes(term) || u.email.toLowerCase().includes(term)
    );
  }

  res.status(200).json({ count: result.length, users: result });
});

/**
 * GET /users/:id
 * Returns a single user by ID.
 */
app.get('/users/:id', authenticateToken, (req, res) => {
  const user = users.find(u => u.id === req.params.id);

  if (!user) {
    return res.status(404).json({ error: `User with id '${req.params.id}' not found.` });
  }

  res.status(200).json(user);
});

/**
 * POST /users
 * Creates a new user.
 * Body: { name, email, age, role }
 */
app.post('/users', authenticateToken, validateUser, (req, res) => {
  const { name, email, age, role } = req.body;

  // Check for duplicate email
  if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
    return res.status(409).json({ error: `A user with email '${email}' already exists.` });
  }

  const newUser = {
    id: uuidv4(),
    name: name.trim(),
    email: email.toLowerCase().trim(),
    age: Number(age),
    role: role || 'user',
    createdAt: new Date().toISOString(),
  };

  users.push(newUser);
  res.status(201).json(newUser);
});

/**
 * PUT /users/:id
 * Replaces a user entirely.
 * Body: { name, email, age, role }
 */
app.put('/users/:id', authenticateToken, validateUser, (req, res) => {
  const index = users.findIndex(u => u.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ error: `User with id '${req.params.id}' not found.` });
  }

  const { name, email, age, role } = req.body;

  // Check duplicate email (ignore current user)
  const duplicate = users.find(
    u => u.email.toLowerCase() === email.toLowerCase() && u.id !== req.params.id
  );
  if (duplicate) {
    return res.status(409).json({ error: `A user with email '${email}' already exists.` });
  }

  const updatedUser = {
    ...users[index],
    name: name.trim(),
    email: email.toLowerCase().trim(),
    age: Number(age),
    role: role || 'user',
    updatedAt: new Date().toISOString(),
  };

  users[index] = updatedUser;
  res.status(200).json(updatedUser);
});

/**
 * PATCH /users/:id
 * Partially updates a user.
 */
app.patch('/users/:id', authenticateToken, validatePartialUser, (req, res) => {
  const index = users.findIndex(u => u.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ error: `User with id '${req.params.id}' not found.` });
  }

  const { name, email, age, role } = req.body;

  // Check duplicate email if updating email
  if (email) {
    const duplicate = users.find(
      u => u.email.toLowerCase() === email.toLowerCase() && u.id !== req.params.id
    );
    if (duplicate) {
      return res.status(409).json({ error: `A user with email '${email}' already exists.` });
    }
  }

  users[index] = {
    ...users[index],
    ...(name && { name: name.trim() }),
    ...(email && { email: email.toLowerCase().trim() }),
    ...(age !== undefined && { age: Number(age) }),
    ...(role && { role }),
    updatedAt: new Date().toISOString(),
  };

  res.status(200).json(users[index]);
});

/**
 * DELETE /users/:id
 * Deletes a user by ID.
 */
app.delete('/users/:id', authenticateToken, (req, res) => {
  const index = users.findIndex(u => u.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ error: `User with id '${req.params.id}' not found.` });
  }

  const deleted = users.splice(index, 1)[0];
  res.status(200).json({ message: 'User deleted successfully.', user: deleted });
});

// ─── Error Handling ───────────────────────────────────────────────────────────
app.use(errorLogger);

app.use((err, req, res, next) => {
  const status = err.status || 500;
  res.status(status).json({
    error: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

// 404 for unknown routes
app.use((req, res) => {
  res.status(404).json({ error: `Route '${req.method} ${req.path}' not found.` });
});

// ─── Start Server ─────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 User Management API running on http://localhost:${PORT}`);
  console.log(`   GET    /health`);
  console.log(`   POST   /auth/token`);
  console.log(`   GET    /users`);
  console.log(`   GET    /users/:id`);
  console.log(`   POST   /users`);
  console.log(`   PUT    /users/:id`);
  console.log(`   PATCH  /users/:id`);
  console.log(`   DELETE /users/:id\n`);
});

module.exports = app;
