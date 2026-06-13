# Task Manager API

Express, MongoDB, JWT backend for the task management machine test.

## Setup

```bash
npm install
cp .env.example .env
npm run db:sync
npm run seed:demo
npm run dev
```

The API runs on `http://localhost:5000` by default.

## Docker Dev Setup

From `/home/rx-desktop/Desktop/others`:

```bash
docker compose up --build
```

Then push schemas/indexes and seed demo data inside the API container:

```bash
docker compose exec api npm run db:sync
docker compose exec api npm run seed:demo
```

## Environment

- `PORT`: API port.
- `MONGO_URI`: MongoDB connection string.
- `JWT_SECRET`: secret used to sign JWT tokens.
- `JWT_EXPIRES_IN`: access token lifetime, for example `15m`.
- `JWT_REFRESH_EXPIRES_IN`: refresh token lifetime, for example `7d`.
- `CLIENT_ORIGIN`: Angular app origin for CORS.

## Main Endpoints

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/refresh`
- `GET /api/users?page=1&limit=10&search=term`
- `PATCH /api/users/:id/team-lead`
- `GET /api/tasks?page=1&limit=10&search=term&status=pending`
- `POST /api/tasks`
- `PATCH /api/tasks/:id`
- `DELETE /api/tasks/:id`

List endpoints return:

```json
{
  "items": [],
  "page": 1,
  "limit": 10,
  "total": 0,
  "totalPages": 1
}
```

## Validation and Security

- Zod validates request body, params, and query strings.
- Auth routes are rate-limited.
- Access tokens are short lived and refresh tokens can renew the session.
- Task and user list endpoints support server-side pagination/search.
- Mongo indexes are defined for task ownership/status and user team lookups.
- API shutdown handles `SIGINT`/`SIGTERM` and closes MongoDB cleanly.

## Roles

- Manager can see users/tasks, assign employees to team leads, and reassign any task.
- Team Lead can manage tasks for self and assigned employees.
- Employee can create and manage only self-owned/self-assigned tasks.

## Demo Seed Data

Run:

```bash
npm run seed:demo
```

Seeded users all use password `Password@123`:

- `manager@example.com`
- `lead1@example.com`
- `lead2@example.com`
- `employee1@example.com`
- `employee2@example.com`
- `employee3@example.com`

The script also assigns employees to team leads and creates sample tasks.
