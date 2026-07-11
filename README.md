# Restaurant Reservation Management System

A full-stack reservation system with separate customer and admin
experiences: React on the frontend, Node.js/Express on the backend,
MongoDB for storage, and JWT for authentication — plus the things that
usually get left out of a 48-hour brief: an automated test suite covering
the conflict-handling logic, request validation, security middleware,
Docker/CI, and a Postman collection.

## Tech Stack

- **Frontend:** React 18 + Vite, React Router, Axios, plain CSS (custom design system, no UI framework)
- **Backend:** Node.js + Express, Joi validation, Helmet + rate limiting
- **Database:** MongoDB + Mongoose
- **Auth:** JSON Web Tokens (JWT), passwords hashed with bcrypt
- **Testing:** Jest + Supertest + mongodb-memory-server
- **Ops:** Docker + docker-compose, GitHub Actions CI

## Quick Start (Docker — recommended)

The fastest way to see the whole system running, with no local MongoDB
install needed:

```bash
docker compose up --build
# in another terminal, once the containers are healthy:
docker compose exec backend npm run seed
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:5000/api
- Seeded logins: `admin@restaurant.com` / `admin123` and
  `jane@example.com` / `password123`
- Optional: export `GROQ_API_KEY=...` before `docker compose up` to enable
  the AI booking assistant on the customer booking page (see [AI Booking
  Assistant](#ai-booking-assistant-optional) below) — everything else
  works with or without it.

## Manual Setup (without Docker)

### Prerequisites
- Node.js 18+
- A MongoDB instance (local `mongod`, Laragon's MongoDB, or a free MongoDB Atlas cluster)

### 1. Backend

```bash
cd backend
cp .env.example .env
# edit .env: set MONGO_URI to your MongoDB connection string,
# set JWT_SECRET to a long random string, and (optionally) GROQ_API_KEY
# to enable the AI booking assistant
npm install
npm run seed     # creates an admin user, a sample customer, and 6 tables
npm run dev       # starts the API on http://localhost:5000
```

### 2. Frontend

```bash
cd frontend
cp .env.example .env
# edit .env if your backend isn't on http://localhost:5000/api
npm install
npm run dev        # starts the app on http://localhost:5173
```

Open `http://localhost:5173`, log in with either seeded account, or
register a new customer account.

## Running the Tests

```bash
cd backend
npm install
npm test
```

The suite spins up an in-memory MongoDB instance (`mongodb-memory-server`)
so it never touches a real database and needs no setup. It covers:

- **Auth:** registration (including that a requested `admin` role is
  silently downgraded to `customer`), duplicate email rejection, login
  success/failure, protected-route access.
- **Reservations (the assignment's key evaluation area):** availability
  filtering by capacity, auto-assignment of the smallest suitable table,
  capacity validation, **double-booking prevention**, a cancelled
  reservation freeing its slot for re-booking, a different table
  remaining bookable for the same date/slot, past-date rejection, invalid
  time-slot rejection, and that a customer can't see or cancel someone
  else's reservation.
- **Tables:** admin-only create/update/delete, customer read-only access,
  inactive tables excluded from availability.
- **Admin:** cross-user visibility, date filtering, cancelling any
  reservation, and rejecting an admin edit that would create a conflict.

CI (`.github/workflows/ci.yml`) runs this suite, plus a frontend build
check, on every push and pull request to `main`.

## API Testing with Postman

Import `backend/postman_collection.json` into Postman. Run **Login
(admin, seeded)** and **Register (customer)** first — their bearer tokens
are captured automatically into collection variables, so every other
request (create table, check availability, book, cancel, admin update...)
is ready to fire immediately.

## Project Structure

```
restaurant-reservation-system/
├── .github/workflows/ci.yml   # test + build on every push/PR
├── docker-compose.yml
├── backend/
│   ├── src/
│   │   ├── app.js             # Express app (importable in tests, no listen())
│   │   ├── server.js          # connects to Mongo, then app.listen()
│   │   ├── config/db.js
│   │   ├── models/            # User, Table, Reservation
│   │   ├── middleware/        # auth, validate (Joi), centralized errorHandler
│   │   ├── validation/        # Joi schemas per endpoint
│   │   ├── controllers/       # auth, table, reservation, admin
│   │   ├── routes/            # /api/auth, /api/tables, /api/reservations, /api/admin
│   │   └── utils/             # asyncHandler, generateToken, ApiError, constants, seed
│   ├── tests/                 # Jest + Supertest suite
│   ├── postman_collection.json
│   ├── Dockerfile
│   └── package.json
└── frontend/
    ├── src/
    │   ├── api/axios.js          # axios instance with JWT interceptor
    │   ├── context/              # AuthContext, ToastContext
    │   ├── routes/ProtectedRoute.jsx
    │   ├── components/           # Navbar, Icons, GuestStepper, TimeSlotPicker,
    │   │                          # ConfirmModal, EmptyState, Skeleton
    │   ├── pages/                 # Landing, Login, Register, NewReservation,
    │   │                           # MyReservations, AdminDashboard, AdminTables
    │   ├── App.jsx, main.jsx, index.css, constants.js
    ├── Dockerfile, nginx.conf
    └── package.json
```

## Assumptions Made

- **Single restaurant, fixed tables.** Tables are seeded/managed by the
  admin; there's no multi-restaurant support.
- **Fixed, discrete time slots.** Rather than free-form start/end times,
  the restaurant operates on six fixed ~90-minute dining slots per day
  (`11:00–12:30` … `21:00–22:30`, see `backend/src/utils/constants.js`).
  This was a deliberate simplification: it makes "overlap" a simple
  equality check (same table + same date + same slot) instead of a
  general interval-overlap problem, while still fully modeling how a
  real restaurant seats a service. It can be swapped for arbitrary
  start/end times later (see Limitations).
- **New registrations are always `customer`.** Admin accounts are
  provisioned via the seed script (or by promoting a user directly in
  the database) to prevent public sign-up from creating admins.
- **Cancellation, not deletion.** Cancelling a reservation sets its
  `status` to `cancelled` rather than deleting the document, preserving
  history and freeing the slot for rebooking.
- **Auto table assignment.** When creating a reservation, the customer
  may pick a specific available table or let the system auto-assign the
  smallest table that fits the party size ("best fit"), to avoid wasting
  large tables on small parties.

## Reservation & Availability Logic

1. A customer requests a `date`, `timeSlot`, and `guests` count.
2. **Availability check** (`GET /api/reservations/availability`): the
   server finds all tables with `capacity >= guests` and `isActive:
   true`, excluding any table that already has a `confirmed` reservation
   for that exact `date` + `timeSlot`.
3. **Booking** (`POST /api/reservations`): re-validates capacity and
   conflict, then creates the reservation.
4. **Race-condition safety:** a MongoDB **partial unique index** on
   `{ table, date, timeSlot }` (only applied when `status: 'confirmed'`)
   guarantees at the database level that two concurrent requests can
   never both book the same table/date/slot — even if both pass the
   application-level check at the same instant. A duplicate-key error
   from this index is caught by the centralized error handler and
   returned as a `409 Conflict`. This is exercised directly in
   `tests/reservations.test.js`.
5. Dates are validated against "today" to prevent booking in the past,
   and the date is stored as a plain `YYYY-MM-DD` string (not a `Date`
   object) to avoid timezone-shift bugs when comparing days.

## Role-Based Access (Customer vs Admin)

- Every protected route requires a valid JWT (`Authorization: Bearer
  <token>`), verified by the `protect` middleware, which loads the user
  and attaches it to `req.user`.
- The `authorize(...roles)` middleware then checks `req.user.role`
  against an allow-list per route.
- **Customer-only:** `POST /api/reservations`, `GET
  /api/reservations/my`, `DELETE /api/reservations/:id` (only their own
  — enforced by comparing `reservation.user` to `req.user._id`).
- **Admin-only:** everything under `/api/admin/*` (view all
  reservations, filter by date/status, update or cancel *any*
  reservation), plus table management (`POST/PUT/DELETE
  /api/tables/...`).
- **Shared:** `GET /api/tables` and `GET /api/reservations/availability`
  are available to any authenticated user, since customers need them to
  book.
- On the frontend, `ProtectedRoute` redirects unauthenticated users to
  `/login` and redirects users with the wrong role away from
  role-specific pages; the Navbar only renders links relevant to the
  logged-in user's role, and the admin view uses a distinct dark theme
  with an "ADMIN" badge so it's visually unmistakable.

## Validation & Security

- **Joi schemas** (`backend/src/validation/schemas.js`) validate every
  write endpoint and the availability query — bad input is rejected
  with a `400` and a specific message before it reaches a controller.
- **Helmet** sets standard security headers.
- **express-rate-limit** throttles the `/api` surface (300 req/15 min per
  IP by default) to blunt brute-force and scraping.
- **express-mongo-sanitize** strips `$`/`.` keys from `body`/`query`/
  `params` to prevent NoSQL operator injection.
- Passwords are hashed with bcrypt and never returned in API responses
  (`select: false` on the schema field).
- No secrets are hard-coded; everything sensitive comes from environment
  variables (`.env.example` provided for both apps).

## Design & UX

The frontend uses a custom "reservation ledger" visual identity rather
than default component styling:

- **Palette:** warm linen paper background, a deep wine-red primary
  accent, and brass highlights — with a distinct charcoal surface for the
  admin area so it's never confused with the customer view.
- **Type:** Fraunces (serif) for headings, Inter for UI text, and IBM
  Plex Mono for dates/times/table numbers, so a booking reads like an
  actual ticket stub.
- **Signature element:** reservations render as perforated **ticket
  cards** (dashed edge + punch holes) instead of plain table rows, on
  both the "My Reservations" and booking-confirmation screens.
- **Interaction details:** a tappable time-slot pill picker, a +/- guest
  stepper, table options shown as seat-dot cards, toast notifications, a
  shared confirm-dialog for cancel/delete actions (replacing
  `window.confirm`), loading skeletons, and empty states with guidance —
  all built with plain CSS and a small hand-rolled icon set (no added UI
  dependency).
- Fully responsive down to mobile, including a collapsing nav menu, and
  visible keyboard focus states throughout.

## AI Booking Assistant (optional)

The customer booking page includes a natural-language assistant: type
something like *"table for 4 tomorrow night"* and it fills in the date,
time slot and guest count for you, ready to check availability.

- Backend: `POST /api/assistant/parse` sends the message to Groq's
  OpenAI-compatible chat completions API (`backend/src/utils/aiClient.js`)
  with a system prompt listing today's date and the restaurant's fixed
  time slots, and asks for strict JSON back.
- **Fully optional** — if `GROQ_API_KEY` isn't set, `GET
  /api/assistant/status` reports `configured: false` and the widget
  simply doesn't render; the manual booking form works exactly the same
  either way.
- Get a free key at https://console.groq.com, put it in
  `backend/.env` as `GROQ_API_KEY` (and optionally `GROQ_MODEL`,
  default `llama-3.3-70b-versatile`).
- Tests in `backend/tests/assistant.test.js` mock the Groq call, so the
  suite never makes a real network request.

## Admin: Analytics, Search, and Floor Plan

Beyond the required list/filter/update/cancel functionality, the admin
dashboard adds:

- **Analytics** (`GET /api/admin/analytics`, computed via a MongoDB
  aggregation pipeline): a 14-day reservations trend line and a
  time-slot popularity bar chart, rendered with Recharts. Zero-count
  days are filled in server-side so the chart's x-axis stays continuous.
- **Search & sortable columns** on the reservations ledger — filter by
  customer name/email client-side, and click any sortable column header
  to reorder by date, time slot, guests or status.
- **Floor plan view** for table management (`FloorPlan.jsx`): tables
  render as shapes sized roughly by capacity and color-coded by active/
  inactive status, so admins get an at-a-glance feel for the room instead
  of only a list. A "List" toggle switches back to the detailed card view.

## API Overview

| Method | Route                          | Access          | Description |
|--------|----------------------------------|------------------|--------------|
| POST   | /api/auth/register               | Public           | Register (always as customer) |
| POST   | /api/auth/login                  | Public           | Login, returns JWT |
| GET    | /api/auth/me                     | Private          | Current user profile |
| GET    | /api/tables                      | Private          | List tables |
| POST   | /api/tables                      | Admin            | Create table |
| PUT    | /api/tables/:id                  | Admin            | Update table |
| DELETE | /api/tables/:id                  | Admin            | Delete table |
| GET    | /api/reservations/availability   | Private          | Check available tables |
| POST   | /api/reservations                | Customer         | Create a reservation |
| GET    | /api/reservations/my             | Customer         | List own reservations |
| DELETE | /api/reservations/:id            | Customer (own)   | Cancel own reservation |
| GET    | /api/admin/reservations          | Admin            | List all (filter by date/status) |
| PUT    | /api/admin/reservations/:id      | Admin            | Update any reservation |
| DELETE | /api/admin/reservations/:id      | Admin            | Cancel any reservation |
| GET    | /api/admin/analytics             | Admin            | Reservation trend + time-slot popularity data |
| GET    | /api/assistant/status            | Private          | Whether the AI assistant is configured |
| POST   | /api/assistant/parse             | Customer         | Parse a free-text booking request into date/timeSlot/guests |

All error responses follow `{ success: false, message }` with the
appropriate HTTP status (400 validation, 401 auth, 403 forbidden, 404 not
found, 409 conflict, 500 server error), handled centrally in
`middleware/errorHandler.js`.

## Deployment

Suggested free-tier path:
- **Database:** MongoDB Atlas (free M0 cluster) — get a `MONGO_URI`.
- **Backend:** Render / Railway — deploy the `backend/` folder as a Web
  Service (or point it at `backend/Dockerfile`), set `MONGO_URI`,
  `JWT_SECRET`, `CLIENT_ORIGIN` (your deployed frontend URL) as
  environment variables, start command `npm start`. After first deploy,
  run `npm run seed` once (a one-off shell/job) to create the demo
  accounts and tables.
- **Frontend:** Vercel / Netlify — deploy the `frontend/` folder, set
  `VITE_API_URL` to your deployed backend's `/api` URL, build command
  `npm run build`, output directory `dist`. (Or deploy the provided
  `frontend/Dockerfile`, which serves the build through nginx.)

_This submission includes the full source code, an automated test suite,
Docker setup, and CI configuration. Because of the constraints of the
sandbox it was generated in (no outbound network access), none of it has
been installed, run, or deployed live — dependencies should be installed
locally (`npm install` in both `backend/` and `frontend/`, or `docker
compose up --build`) and the app/tests run before deployment._

## Known Limitations

- Fixed time slots rather than arbitrary start/end times.
- No email/SMS confirmation or notifications (explicitly out of scope).
- No payments (explicitly out of scope).
- No pagination on the admin reservations list (fine at small scale;
  would need it for a high-volume restaurant).
- Table capacity is treated as an exact minimum fit; there's no "combine
  two tables for a large party" logic.
- No frontend component/E2E tests yet (backend API is covered; frontend
  relies on manual verification and the CI build check).

## Areas for Improvement With More Time

- Add frontend tests (React Testing Library for components, Playwright
  for an end-to-end booking flow).
- Support arbitrary time ranges with real interval-overlap checks
  instead of fixed slots.
- Add pagination/sorting to admin reservation views and a calendar/grid
  UI showing table occupancy at a glance.
- Allow admins to promote/demote user roles from the UI instead of only
  via direct DB access or the seed script.
- Add structured logging (e.g. pino) and basic request tracing for
  production debugging.
- Add optimistic UI updates for a snappier feel on slower connections.
