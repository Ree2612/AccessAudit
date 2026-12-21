# AccessAudit

AccessAudit is an access governance MVP for managing employee identities, application permissions, access reviews and audit history. It helps administrators identify stale or excessive privileges with transparent rule-based risk scoring. The application uses a React frontend, an Express REST API and MongoDB through Mongoose.

**Live demo:** https://accessaudit-atp1.vercel.app/

> **Scope:** AccessAudit is a review and governance tool. It does not provide real-time security monitoring or AI-driven risk detection.

## Problem

Organizations often lack one place to see which employees have access to which business systems, who approved that access, and whether it is still needed. AccessAudit centralizes those records, supports reviewer decisions and provides a traceable history of access-related changes.

## Features

- Self-registration, login and logout with bcrypt password hashes and JWT authentication; only the first account or an administrator can create administrator accounts.
- Standard user, reviewer and admin roles, protected API routes and role-based write permissions.
- Employee and application directory CRUD, search, filters and pagination.
- Permission assignments, access requests, approvals, revocations and review history.
- MongoDB-backed dashboard counts, review status, recent requests, activity and risk summaries.
- Explainable risk scores for inactive employees with access, elevated roles, job-title mismatch, unusually many systems and overdue reviews.
- Activity events stored in MongoDB.
- Fictional seed records; seed administrator credentials are supplied through environment variables.
- Responsive Vite/React UI with React Router, Axios, Tailwind CSS, Lucide icons and Recharts.
- Express serverless entry point and Vercel rewrite/build configuration.

## Technology

| Area | Technologies |
| --- | --- |
| Frontend | React 18, Vite, Tailwind CSS, React Router DOM, Axios, Lucide React, Recharts |
| Backend | Node.js, Express 4, Mongoose, express-validator |
| Database | MongoDB Atlas or another MongoDB deployment |
| Authentication | JWT, bcryptjs |
| Tests | Vitest 4, Testing Library, Node test runner, Supertest, mongodb-memory-server |
| Deployment preparation | Vercel static build and serverless function |

## Architecture

```text
client/                 React SPA and Vite configuration
  src/components/       Shared layout, form, modal and data components
  src/context/          Authentication context
  src/pages/            Dashboard and governance pages
  src/services/         Axios API client
server/
  config/               Mongoose connection
  controllers/          REST request handlers
  middleware/           Authentication, authorization, validation and errors
  models/               Mongoose schemas and indexes
  routes/               Versioned-by-prefix REST routes under /api
  scripts/              Safe fictional demo seed
  services/             Activity logging and risk scoring
  tests/                In-memory MongoDB API integration tests
api/index.js            Vercel-compatible Express/MongoDB handler
vercel.json             Vercel build and SPA/API rewrites
```

### MongoDB collections and relationships

- `User`: unique email, password hash (excluded from normal queries), role and active status.
- `Employee`: unique employee ID and email, department, job title, employment status and joining date.
- `Application`: unique name, category, business owner and active status.
- `AccessAssignment`: references an employee and application; role, permissions, review and revocation timestamps.
- `AccessRequest`: requested employee/application/role, requester and decision reviewer references, reason and comment.
- `AccessReview`: assignment and employee references, reviewer, status, due date and decision comment.
- `ActivityLog`: actor reference, action, entity reference, description, metadata and timestamps.

Schemas use Mongoose timestamps, validation and indexes for identity, status, references and audit queries.

## Setup

Requirements: Node.js 20+ and npm. A MongoDB URI is required to run the API. Tests create an isolated in-memory MongoDB instance and do not use production credentials.

1. Install dependencies from the repository root:

   ```sh
   npm install
   ```

2. Create the backend environment file:

   ```sh
   cp server/.env.example server/.env
   ```

   On PowerShell use `Copy-Item server/.env.example server/.env`; on macOS/Linux use `cp server/.env.example server/.env`. Set `MONGO_URI` and a random `JWT_SECRET` of at least 32 characters. Passwords must be at least 10 characters and no more than 72 UTF-8 bytes (bcrypt's input limit). Do not commit `.env` files.

3. Optionally add fictional demonstration data. Set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `server/.env` (password must be at least 10 characters), then run:

   ```sh
   npm run seed
   ```

   The seed script only inserts missing demo records; it does not clear collections or overwrite existing records. All sample identities use the reserved `.test` domain. The admin password is never hardcoded.

4. Start the frontend and backend together:

   ```sh
   npm run dev
   ```

   The Vite client runs at `http://localhost:5173` and proxies `/api` requests to the Express API on port `5000`. Alternatively, run `npm run dev --workspace server` and `npm run dev --workspace client` in separate terminals.

5. Create the first administrator before sharing the site. After an administrator exists, public sign-ups receive the standard `user` role and can use the workspace without administrator or reviewer decision permissions. An administrator may assign a reviewer role through an authenticated registration request. Because self-registered accounts can access workspace data, use this mode only when the deployment is intended for its users; there is no email verification or organization-domain restriction yet.

The backend exits with an explicit startup error if `MONGO_URI` is missing or the database cannot connect.

## Environment variables

### Server (`server/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `MONGO_URI` | Yes | MongoDB connection string. Use Atlas for hosted deployment. |
| `JWT_SECRET` | Yes | Secret used to sign API access tokens. Use a high-entropy private value. |
| `PORT` | No | Local API port; defaults to `5000`. |
| | `CLIENT_URL` | Deployment only | Extra allowed browser origins, comma-separated (e.g. `https://accessaudit-atp1.vercel.app`). `http://localhost:5173` is always allowed. ||
| `SEED_ADMIN_EMAIL` | Only for seed | Email for the fictional demo administrator. |
| `SEED_ADMIN_PASSWORD` | Only for seed | Secret for the demo administrator; at least 10 characters. |

### Client

`client/.env.example` sets `VITE_API_URL=/api`. The Vite development server proxies this path to the local Express API; the same relative API path is used by the Vercel deployment. If the API is hosted separately, set `VITE_API_URL` to that deployment's `/api` base URL and configure the server's `CLIENT_URL` accordingly.

## API overview

All successful responses use `{ "success": true, "data": ... }`; list responses also include pagination metadata. Errors use `{ "success": false, "error": { "message": ... } }`. Authenticated requests send `Authorization: Bearer <token>`.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Health endpoint |
| `POST` | `/api/auth/register` | Register the first admin, self-register as a standard user, or (admin only) create a reviewer/admin |
| `POST` | `/api/auth/login` | Sign in and receive an 8-hour JWT |
| `POST` | `/api/auth/logout` | Record logout activity (client removes its token) |
| `GET`, `PATCH` | `/api/auth/me` | Read or update the signed-in profile name |
| `GET`, `POST` | `/api/employees` | List/search/filter employees; create (admin) |
| `GET`, `PUT`, `DELETE` | `/api/employees/:id` | Read, update or deactivate an employee |
| `GET`, `POST` | `/api/applications` | List/search/filter applications and access counts; create (admin) |
| `GET`, `PUT`, `DELETE` | `/api/applications/:id` | Read/update/delete; deletion is blocked while access is active |
| `GET`, `POST` | `/api/access/assignments` | List or assign employee access |
| `PUT`, `DELETE` | `/api/access/assignments/:id` | Change permissions or revoke an assignment |
| `GET`, `POST` | `/api/access/requests` | List and create access requests |
| `PATCH` | `/api/access/requests/:id/decision` | Approve or reject a request |
| `GET`, `POST` | `/api/access/reviews` | List reviews and start reviews from active assignments |
| `PATCH` | `/api/access/reviews/:id/decision` | Approve (retain) or reject (revoke) access |
| `GET` | `/api/dashboard` | Database-derived dashboard statistics and recent records |
| `GET` | `/api/risks` | Rule-based risk scores, reasons and remediation recommendations |
| `GET` | `/api/activity` | Paginated activity history with action/entity filters |

List endpoints accept `page` and `limit` (maximum 100). Employee lists accept `search`, `department` and `employmentStatus`; application lists accept `search`, `category` and `status`.

## Testing and verification

Run the suites and production build from the root:

```sh
npm test
npm run build
git diff --check
```

**Verified:** `npm test` passed with 3 React UI tests and 12 server tests (including an in-memory MongoDB API workflow); `npm run build` generated the production frontend successfully; `git diff --check` passed. The API workflow tests cover registration/login, invalid credentials and tokens, role enforcement, input validation, duplicate employee email, CRUD, access requests, review decisions, revocation, dashboard/risk data and activity persistence. Risk unit tests cover inactive identities, stale/elevated access, high application counts and job-title mismatch.

## Vercel deployment preparation

1. Import the repository into Vercel and keep the project root at the repository root.
2. Configure server environment variables in Vercel: `MONGO_URI`, `JWT_SECRET`, and `CLIENT_URL` set to the deployed frontend origin. Use a restricted MongoDB Atlas database user and network access policy.
3. Keep the build command `npm run build`, output directory `client/dist`, and the repository's `vercel.json` rewrites. The root `api/index.js` handler connects to MongoDB and serves the Express application.
4. Set `VITE_API_URL=/api` (or leave it unset, since the frontend defaults to `/api`) for the production build.
5. Deploy manually from Vercel after configuring the environment; no automatic deployment has been performed as part of this work.

Do not configure `SEED_ADMIN_PASSWORD` as a production value unless intentionally seeding a new isolated environment. Register the administrator through the first-admin flow or seed the database securely before making the deployment available.

## Demonstration and screenshots

### Dashboard
<img width="1440" height="1486" alt="dashboard" src="https://github.com/user-attachments/assets/0ed22240-258e-4f02-8192-99a2de8ebd9b" />

*Figure 1: AccessAudit dashboard displaying access governance statistics, risk insights and activity overview.*

### Employee Management

<img width="1440" height="1000" alt="employees" src="https://github.com/user-attachments/assets/4ef59654-79d0-475a-93ab-bd1720662767" />

*Figure 2: Employee Management – Viewing and managing employee records, roles and organisational information.*

### Access Reviews

<img width="1440" height="1000" alt="access-reviews" src="https://github.com/user-attachments/assets/d4ba57aa-eed7-40c7-b34f-a7d639577cc0" />

*Figure 3: Access Reviews – Reviewing user access permissions and managing access review decisions to support access governance and compliance.*

### Risk Analysis

<img width="1440" height="1600" alt="risk-analysis" src="https://github.com/user-attachments/assets/698b4670-e535-4549-af29-561473309ab5" />

*Figure 4: Risk Analysis – Identifying and visualising access-related risks through risk scores, severity levels and risk assessment insights.*


## AI Development Experience (Code0)

I used the Code0 VS Code extension for understanding the existing project structure, developing React components, creating backend APIs, integrating MongoDB, and debugging application issues. It helped most with implementing access management workflows, connecting frontend components with backend APIs, and identifying errors during development. I checked its output by reviewing the generated code, testing API endpoints, verifying database operations, and running the application locally. One thing I had to fix was API integration and error handling to ensure that frontend requests were correctly processed by the backend and appropriate responses were displayed.
This log records actual Code0-assisted work in this session and the independent checks performed; it does not imply that a hosted deployment or live Atlas connection was tested.

| Activity and instruction | How Code0 assisted | Independent verification | Outcome |
| --- | --- | --- | --- |
| Inspect the existing AccessAudit project before changing it. | Inspected the local checkout and repository snapshot before scaffolding. | Checked the branch, working tree and files; the project initially contained only a brief README. | Confirmed there was no existing app or dashboard code to overwrite. |
| Create the Express API, backend controllers and database schemas for access governance. | Added modular Mongoose models, auth/role/validation middleware, REST controllers and risk/activity services. | Ran the server test suite against in-memory MongoDB and asserted API responses and persisted records. | Authentication, core resource flows and access review decisions are exercised by integration coverage. |
| Add a transparent, explainable risk analysis service. | Implemented deterministic rule-based classification with reasons and remediation suggestions. | Ran unit cases for inactive-user access, privilege, number of systems, review age and job-title mismatch. | Scores and recommendations are derived from supplied database records; no AI or monitoring claim is made. |
| Build and integrate the React access-governance interface. | Added protected routes, dashboard charts, CRUD pages, access/review actions, risk, activity and profile screens. | Ran the React login/registration UI test and produced the Vite production build. | The client has functional API-backed workflows and responsive layouts. |
| Debug API integration and test failures, then review the dependency warnings. | Used test failures to correct the matcher setup and align integration assertions; reviewed the Vitest advisory and upgraded the test runner. | Re-ran `npm test`, `npm run build` and `git diff --check` on Vitest 4.1.12. | The tests and build pass with the patched test runner; remaining dependency advisories are documented below. |

## Limitations

- Organization-wide settings are read-only; user profile name updates are supported.
- There is no password reset or token revocation list; JWTs expire after eight hours.
- Login has no rate limiting.
- Multiple pending reviews can be created for the same access assignment.
- Deleting an application with only revoked access leaves old records referring to it.
- Access can be requested or assigned for inactive or terminated employees.
- There is no screen for creating reviewer accounts; this is only possible through the API.
- The risk engine is a small, explainable heuristic. It is not a compliance certification, real-time monitor or AI system.
- The demo seed records are fictional and only intended for isolated demonstrations.
- `npm audit` reports 6 advisories (1 moderate, 1 high and 4 critical), involving packages such as Mongoose and React Router. The suggested fixes include breaking upgrades and have not been applied.
