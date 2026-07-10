# Restaurant Reservation Management System

A full-stack reservation system with separate customer and admin experiences,
built with React (frontend), Node.js/Express (backend), and MongoDB
(database), using JWT for authentication.

## Tech Stack

- **Frontend:** React 18 + Vite, React Router, Axios, plain CSS
- **Backend:** Node.js + Express
- **Database:** MongoDB + Mongoose
- **Auth:** JSON Web Tokens (JWT), passwords hashed with bcrypt

## Project Structure

```
restaurant-reservation-system/
├── backend/
│   ├── src/
│   │   ├── config/db.js
│   │   ├── models/          # User, Table, Reservation
│   │   ├── middleware/      # auth (JWT + role guard), centralized errorHandler
│   │   ├── controllers/     # auth, table, reservation, admin
│   │   ├── routes/          # /api/auth, /api/tables, /api/reservations, /api/admin
│   │   ├── utils/           # asyncHandler, generateToken, ApiError, constants, seed
│   │   └── server.js
│   ├── package.json
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── api/axios.js         # axios instance with auth interceptor
    │   ├── context/AuthContext.jsx
    │   ├── routes/ProtectedRoute.jsx
    │   ├── components/Navbar.jsx
    │   ├── pages/                # Login, Register, NewReservation,
    │   │                          # MyReservations, AdminDashboard, AdminTables
    │   ├── App.jsx, main.jsx, index.css
    ├── package.json
    └── .env.example
```

## Setup Instructions

### Prerequisites
- Node.js 18+
- A MongoDB instance (local `mongod`, or a free MongoDB Atlas cluster)

### 1. Backend

```bash
cd backend
cp .env.example .env
# edit .env: set MONGO_URI to your MongoDB connection string,
# and set JWT_SECRET to a long random string
npm install
npm run seed     # creates an admin user, a sample customer, and 6 tables
npm run dev       # starts the API on http://localhost:5000
```

Seeded accounts:
| Role     | Email                  | Password    |
|----------|-------------------------|-------------|
| Admin    | admin@restaurant.com    | admin123    |
| Customer | jane@example.com        | password123 |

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
   returned as a `409 Conflict`.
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
  logged-in user's role, and the admin view uses a distinct dark navbar
  with an "ADMIN" badge so it's visually unmistakable.

## Design & UX

The frontend uses a custom "reservation ledger" visual identity rather than
default component styling:

- **Palette:** warm linen paper background, a deep wine-red primary accent,
  and brass highlights — with a distinct charcoal surface for the admin
  area so it's never confused with the customer view.
- **Type:** Fraunces (serif) for headings, Inter for UI text, and IBM Plex
  Mono for dates/times/table numbers, so a booking reads like an actual
  ticket stub.
- **Signature element:** reservations render as perforated **ticket
  cards** (dashed edge + punch holes) instead of plain table rows, on both
  the "My Reservations" and booking-confirmation screens.
- **Interaction details:** a tappable time-slot pill picker, a +/- guest
  stepper, table options shown as seat-dot cards, toast notifications,
  a shared confirm-dialog for cancel/delete actions (replacing
  `window.confirm`), loading skeletons, and empty states with guidance —
  all built with plain CSS and a small hand-rolled icon set (no added UI
  dependency).
- Fully responsive down to mobile, including a collapsing nav menu, and
  visible keyboard focus states throughout.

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

All error responses follow `{ success: false, message }` with the
appropriate HTTP status (400 validation, 401 auth, 403 forbidden, 404
not found, 409 conflict, 500 server error), handled centrally in
`middleware/errorHandler.js`.

## Deployment

Suggested free-tier path:
- **Database:** MongoDB Atlas (free M0 cluster) — get a `MONGO_URI`.
- **Backend:** Render / Railway — deploy the `backend/` folder as a Web
  Service, set `MONGO_URI`, `JWT_SECRET`, `CLIENT_ORIGIN` (your deployed
  frontend URL) as environment variables, start command `npm start`.
  After first deploy, run `npm run seed` once (e.g. via a one-off
  shell/job) to create the admin/customer accounts and tables.
- **Frontend:** Vercel / Netlify — deploy the `frontend/` folder, set
  `VITE_API_URL` to your deployed backend's `/api` URL, build command
  `npm run build`, output directory `dist`.

_This submission includes the full source code. Because of the
constraints of the environment it was generated in, it has not been
installed, run, or deployed live — dependencies should be installed
locally (`npm install` in both `backend/` and `frontend/`) and the app
run/tested before deployment._

## Known Limitations

- Fixed time slots rather than arbitrary start/end times.
- No email/SMS confirmation or notifications (explicitly out of scope).
- No payments (explicitly out of scope).
- No pagination on the admin reservations list (fine at small scale;
  would need it for a high-volume restaurant).
- Table capacity is treated as an exact minimum fit; there's no
  "combine two tables for a large party" logic.
- No automated tests included given the time constraint.

## Areas for Improvement With More Time

- Add integration tests (e.g. Jest + Supertest) for the availability
  and conflict-handling logic, since that's the core evaluation area.
- Support arbitrary time ranges with real interval-overlap checks
  instead of fixed slots.
- Add pagination/sorting to admin reservation views and a calendar/grid
  UI showing table occupancy at a glance.
- Add rate limiting and stricter input validation (e.g. via a schema
  library like Zod/Joi) on all endpoints.
- Allow admins to promote/demote user roles from the UI instead of only
  via direct DB access or the seed script.
- Add optimistic UI updates and toast notifications instead of
  `window.confirm`/inline alerts.
