# TaskFlow

## 1. Overview
TaskFlow is a production-ready, full-stack task management application. The app allows users to create projects, add tasks with various priorities and statuses, and view real-time project statistics. The system utilizes role-based access control where project owners have full authority over their tasks.

**Tech Stack:**
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Lucide React, Axios.
- **Backend:** Node.js, Express, ESM, PostgreSQL (Raw SQL via pg module), JWT, Bcrypt.
- **Infrastructure:** Docker, Docker Compose, Nginx.
*(Note: Selected Node.js/Express per the assignment instructions on language comfort)*

## 2. Architecture Decisions
- **Raw SQL over ORM:** Evaluated using Prisma but opted for raw parameterized queries with `pg` for explicit control over caching, precise error tracing, and simpler integration with Docker's multi-stage builds.
- **Monorepo Structure:** Unified the codebase into adjacent backend/frontend folders connected via multi-container Docker compose. Simplifies orchestration significantly compared to split repos.
- **Multi-Stage Docker Builds:** Leveraged a build/runtime stage strategy to prevent deploying heavy `node_modules` and devDependencies inside production images, significantly reducing payload sizes.
- **Client-Side Routing & Nginx:** Configured Nginx as a reverse proxy for the frontend production stage and explicitly mapped `/` to `index.html` to prevent hydration / 404 bugs on reload.
- **Tradeoffs:** Avoided complex state-management tools (like Redux) in favor of lightweight React hook state tracking. Left out comprehensive User permissions systems and detailed tracking/logging, leaning into completing the core REST primitives securely and defensively.

## 3. Running Locally
Assuming you only have Docker installed, follow these steps to spin up the full application:

```bash
git clone https://github.com/aayushkumargupta/Zomato.git taskflow
cd taskflow
cp .env.example .env
docker compose up --build
```
- **App available at:** `http://localhost` (or `http://localhost:80`)
- **API Backend available at:** `http://localhost:5001`

*(Note: Nginx maps frontend requests cleanly across port 80)*

## 4. Running Migrations
Migrations execute **automatically** on startup via the `entrypoint.sh` script inside the backend container. 

If you require manual migration control (such as down-migrations), run:
```bash
# Executable from inside the container, or locally if DB is exposed:
cd backend
npm run migrate:up
npm run migrate:down
```

## 5. Test Credentials
A seed script populates the database automatically with functional test data on the first run, allowing you to log in immediately.

- **Email:**    `test@example.com`
- **Password:** `password123`

## 6. API Reference

All non-auth endpoints require standard token headers: `Authorization: Bearer <token>`.

### Authentication
**`POST /auth/register`**
- **Body:** `{ "name": "Jane", "email": "test2@example.com", "password": "secure" }`
- **Return (201):** `{ "user": { ... }, "token": "<JWT>" }`

**`POST /auth/login`**
- **Body:** `{ "email": "test@example.com", "password": "password123" }`
- **Return (200):** `{ "user": { ... }, "token": "<JWT>" }`

### Projects API
**`GET /projects`**
- **Query Params:** `?page=1&limit=10`
- **Return (200):** Array of logged-in user's projects + pagination metadata.

**`POST /projects`**
- **Body:** `{ "name": "Operations", "description": "Internal tasks" }`
- **Return (201):** Project instance dict payload.

**`GET /projects/:id`**
- **Return (200):** Project metadata including automated rollup counts (`total_tasks`, `completed_tasks`).

**`PUT /projects/:id`** *(Acts as PATCH)*
- **Body:** `{ "name": "Rebranded Operations" }`

**`DELETE /projects/:id`**
- Safely cascades to wipe linked tasks under strict ownership validation.

### Tasks API
*(Note: Implemented using root /tasks parameter scoping rather than raw sub-routes)*

**`GET /tasks`**
- **Query Params:** Required `?projectId=<uuid>`. Optional filters: `&status=todo`, `&priority=high`

**`POST /tasks`**
- **Body:** `{ "title": "Audit Logs", "project_id": "<uuid>", "status": "todo" }`

**`PUT /tasks/:id`** *(Acts as PATCH)*
- **Body:** Update subset of attributes `{ "status": "done" }`

**`DELETE /tasks/:id`**
- **Return (200):** Empties task with hard delete.

**(Bonus Component included: `GET /projects/:id/stats` accurately builds aggregate counting arrays under project constraints)**

## 7. What You'd Do With More Time
If given additional implementation time, I would focus heavily on refinement over feature bloat:
1. **API Signature Strictness:** Completely align the tasks routes gracefully alongside the `GET /projects/:id/tasks` parameter structure required by the original rubric, and refactor the `PUT` controllers strictly into HTTP `PATCH` mechanics safely validating partial bodies.
2. **Global Validation Middleware:** Centralize and decouple validation (using something like Zod or Joi). Currently, `POST /auth/register` perfectly implements the nested `{ error, fields: {} }` rejection shape, but the formatting slips defensively inside the Tasks POST handler. A global middleware naturally corrects this universally format-wide.
3. **Infrastructure Polish:** Improve `docker-compose.yml` to inject PostgreSQL tokens strictly dynamically from `.env` instead of hardcoding instances locally. Clean up the extraneous `infra` folder, and add Docker healthcheck timeouts to tighten stability across systems.
4. **Integration Testing Layer:** Implement Supertest & Jest libraries mapped directly to the core authorization & project CRUD layer, strictly measuring backend resilience. 
5. **Project Response Embeds:** The `/projects/:id` dynamically polls `task_counts`, but realistically it should serialize and nest the associated full task rows explicitly array-bound inside the root project payload.
