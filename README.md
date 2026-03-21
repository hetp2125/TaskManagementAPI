# User Management API

A RESTful API built with **Node.js** and **Express.js** for managing users. Features full CRUD operations, JWT authentication middleware, request logging middleware, and input validation.

---

## Features

- **CRUD Endpoints** — Create, Read, Update, and Delete users
- **JWT Authentication Middleware** — All user routes are protected
- **Request Logging Middleware** — Logs every request to console and `logs/requests.log`
- **Input Validation Middleware** — Validates name, email, age, and role on every write
- **Query Filtering** — Filter users by `role` or search by `name`/`email`
- **Automated Tests** — Full test suite using Jest + Supertest

---

## Project Structure

```
user-management-api/
├── index.js                  # Main app entry point
├── middleware/
│   ├── auth.js               # JWT authentication middleware
│   ├── logger.js             # Request & error logging middleware
│   └── validation.js         # Input validation middleware
├── tests/
│   └── api.test.js           # Jest + Supertest test suite
├── logs/                     # Auto-created at runtime
│   └── requests.log
├── package.json
├── .gitignore
└── README.md
```

---

## Getting Started

### Prerequisites

- Node.js v18+
- npm

### Installation

```bash
git clone https://github.com/<your-username>/user-management-api.git
cd user-management-api
npm install
```

### Run the server

```bash
npm start         # Production
npm run dev       # Development (auto-reload with nodemon)
```

The API will be available at `http://localhost:3000`.

---

## Authentication

All `/users` routes require a valid **JWT Bearer token**.

### Get a token

```http
POST /auth/token
Content-Type: application/json

{
  "username": "admin",
  "password": "secret"
}
```

**Response:**
```json
{ "token": "<jwt>" }
```

Use the token in subsequent requests:

```
Authorization: Bearer <token>
```

---

## API Endpoints

### Health Check

| Method | Path      | Auth | Description        |
|--------|-----------|------|--------------------|
| GET    | /health   | No   | Server health check|

### Auth

| Method | Path         | Auth | Description       |
|--------|--------------|------|-------------------|
| POST   | /auth/token  | No   | Get a JWT token   |

### Users

| Method | Path          | Auth | Description                    |
|--------|---------------|------|--------------------------------|
| GET    | /users        | Yes  | List all users (supports filter) |
| GET    | /users/:id    | Yes  | Get a user by ID               |
| POST   | /users        | Yes  | Create a new user              |
| PUT    | /users/:id    | Yes  | Replace a user fully           |
| PATCH  | /users/:id    | Yes  | Partially update a user        |
| DELETE | /users/:id    | Yes  | Delete a user                  |

### Query Parameters (GET /users)

| Param    | Description                                 | Example              |
|----------|---------------------------------------------|----------------------|
| `role`   | Filter by role                              | `?role=admin`        |
| `search` | Search by name or email (case-insensitive)  | `?search=alice`      |

---

## Request & Response Examples

### Create a user

```http
POST /users
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "age": 27,
  "role": "user"
}
```

```json
{
  "id": "a1b2c3d4-...",
  "name": "Jane Doe",
  "email": "jane@example.com",
  "age": 27,
  "role": "user",
  "createdAt": "2025-03-21T10:00:00.000Z"
}
```

### Validation error

```json
{
  "error": "Validation failed.",
  "details": [
    "email must be a valid email address (e.g. user@example.com).",
    "age must be a whole number between 1 and 120."
  ]
}
```

---

## Validation Rules

| Field  | Rules                                                   |
|--------|---------------------------------------------------------|
| name   | Required, string, 2–100 characters                      |
| email  | Required, valid email format                            |
| age    | Required, integer, 1–120                                |
| role   | Optional, must be `admin`, `user`, or `moderator`       |

---

## Middleware

### 1. Request Logger (`middleware/logger.js`)
- Logs method, path, status code, duration, IP, and user-agent for every request
- Writes to `logs/requests.log` and the console
- Log levels: `INFO`, `WARN` (4xx), `ERROR` (5xx)

### 2. JWT Auth (`middleware/auth.js`)
- Validates `Authorization: Bearer <token>` header on all `/users` routes
- Returns `401` for missing/expired tokens, `403` for invalid tokens

### 3. Validation (`middleware/validation.js`)
- `validateUser` — Full validation for POST and PUT
- `validatePartialUser` — Partial validation for PATCH (at least one field required)

---

## Running Tests

```bash
npm test
```

The test suite covers:
- Auth token generation and rejection
- All CRUD endpoints (happy path + error cases)
- Validation errors (missing fields, bad email, invalid age, unknown role)
- Authentication guard (401 without token)
- 404 for unknown routes

---

## Environment Variables

| Variable         | Default                          | Description              |
|------------------|----------------------------------|--------------------------|
| `PORT`           | `3000`                           | Server port              |
| `JWT_SECRET`     | `super-secret-dev-key-...`       | JWT signing secret       |
| `JWT_EXPIRES_IN` | `1h`                             | JWT expiry duration      |
| `NODE_ENV`       | *(unset)*                        | Set to `development` for stack traces in errors |
