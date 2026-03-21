const request = require('supertest');
const app = require('../index');

let authToken = '';

// ─── Auth ─────────────────────────────────────────────────────────────────────
describe('POST /auth/token', () => {
  it('returns a JWT for valid credentials', async () => {
    const res = await request(app)
      .post('/auth/token')
      .send({ username: 'admin', password: 'secret' });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('token');
    authToken = res.body.token;
  });

  it('rejects invalid credentials with 401', async () => {
    const res = await request(app)
      .post('/auth/token')
      .send({ username: 'admin', password: 'wrong' });
    expect(res.status).toBe(401);
  });
});

// ─── Health ───────────────────────────────────────────────────────────────────
describe('GET /health', () => {
  it('returns status ok without auth', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});

// ─── GET /users ───────────────────────────────────────────────────────────────
describe('GET /users', () => {
  it('returns all users when authenticated', async () => {
    const res = await request(app)
      .get('/users')
      .set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('users');
    expect(Array.isArray(res.body.users)).toBe(true);
    expect(res.body.users.length).toBeGreaterThan(0);
  });

  it('returns 401 without a token', async () => {
    const res = await request(app).get('/users');
    expect(res.status).toBe(401);
  });

  it('filters users by role', async () => {
    const res = await request(app)
      .get('/users?role=admin')
      .set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    res.body.users.forEach(u => expect(u.role).toBe('admin'));
  });

  it('searches users by name', async () => {
    const res = await request(app)
      .get('/users?search=alice')
      .set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body.users.some(u => u.name.toLowerCase().includes('alice'))).toBe(true);
  });
});

// ─── GET /users/:id ───────────────────────────────────────────────────────────
describe('GET /users/:id', () => {
  it('returns a user by ID', async () => {
    const res = await request(app)
      .get('/users/1')
      .set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe('1');
  });

  it('returns 404 for unknown ID', async () => {
    const res = await request(app)
      .get('/users/999')
      .set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(404);
  });
});

// ─── POST /users ──────────────────────────────────────────────────────────────
describe('POST /users', () => {
  let createdId;

  it('creates a new user with valid data', async () => {
    const res = await request(app)
      .post('/users')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ name: 'David Lee', email: 'david@example.com', age: 30, role: 'user' });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('id');
    expect(res.body.email).toBe('david@example.com');
    createdId = res.body.id;
  });

  it('rejects duplicate email with 409', async () => {
    const res = await request(app)
      .post('/users')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ name: 'Duplicate', email: 'david@example.com', age: 25 });
    expect(res.status).toBe(409);
  });

  it('rejects missing name with 400', async () => {
    const res = await request(app)
      .post('/users')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ email: 'noname@example.com', age: 25 });
    expect(res.status).toBe(400);
    expect(res.body.details).toEqual(expect.arrayContaining([expect.stringContaining('name')]));
  });

  it('rejects invalid email with 400', async () => {
    const res = await request(app)
      .post('/users')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ name: 'Test', email: 'not-an-email', age: 25 });
    expect(res.status).toBe(400);
  });

  it('rejects invalid age with 400', async () => {
    const res = await request(app)
      .post('/users')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ name: 'Test', email: 'test@example.com', age: 999 });
    expect(res.status).toBe(400);
  });

  it('rejects invalid role with 400', async () => {
    const res = await request(app)
      .post('/users')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ name: 'Test', email: 'testrole@example.com', age: 25, role: 'superadmin' });
    expect(res.status).toBe(400);
  });

  // Cleanup
  afterAll(async () => {
    if (createdId) {
      await request(app)
        .delete(`/users/${createdId}`)
        .set('Authorization', `Bearer ${authToken}`);
    }
  });
});

// ─── PUT /users/:id ───────────────────────────────────────────────────────────
describe('PUT /users/:id', () => {
  it('fully updates an existing user', async () => {
    const res = await request(app)
      .put('/users/2')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ name: 'Bob Updated', email: 'bob.updated@example.com', age: 35, role: 'moderator' });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Bob Updated');
    expect(res.body.role).toBe('moderator');
  });

  it('returns 404 for unknown ID', async () => {
    const res = await request(app)
      .put('/users/999')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ name: 'Ghost', email: 'ghost@example.com', age: 20 });
    expect(res.status).toBe(404);
  });
});

// ─── PATCH /users/:id ─────────────────────────────────────────────────────────
describe('PATCH /users/:id', () => {
  it('partially updates a user', async () => {
    const res = await request(app)
      .patch('/users/3')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ age: 25 });
    expect(res.status).toBe(200);
    expect(res.body.age).toBe(25);
  });

  it('rejects PATCH with no fields', async () => {
    const res = await request(app)
      .patch('/users/3')
      .set('Authorization', `Bearer ${authToken}`)
      .send({});
    expect(res.status).toBe(400);
  });
});

// ─── DELETE /users/:id ────────────────────────────────────────────────────────
describe('DELETE /users/:id', () => {
  it('deletes an existing user', async () => {
    // Create a temp user first
    const create = await request(app)
      .post('/users')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ name: 'Temp User', email: 'temp@example.com', age: 20 });
    const id = create.body.id;

    const res = await request(app)
      .delete(`/users/${id}`)
      .set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body.message).toContain('deleted');
  });

  it('returns 404 when deleting non-existent user', async () => {
    const res = await request(app)
      .delete('/users/does-not-exist')
      .set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(404);
  });
});

// ─── Unknown Routes ───────────────────────────────────────────────────────────
describe('Unknown routes', () => {
  it('returns 404 for unregistered paths', async () => {
    const res = await request(app).get('/unknown-route');
    expect(res.status).toBe(404);
  });
});
