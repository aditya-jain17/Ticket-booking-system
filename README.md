# TicketNest: Event Ticket Booking System

TicketNest is a full-stack web app for browsing events and booking tickets. Attendees can register, search and filter upcoming events, book a chosen number of tickets and cancel bookings. Admins can create, edit and delete events and add seats.

It was built for the Incubyte TDD Kata (Event Ticket Booking System). The backend was developed test-first with a Red, Green, Refactor history.

## Table of contents

1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [Prerequisites](#prerequisites)
4. [Backend setup](#backend-setup)
5. [Frontend setup](#frontend-setup)
6. [Environment variables](#environment-variables)
7. [Running tests](#running-tests)
8. [API reference](#api-reference)
9. [Business rules](#business-rules)
10. [Screenshots](#screenshots)
11. [Test report](#test-report)
12. [My AI Usage](#my-ai-usage)
13. [Known limitations](#known-limitations)
14. [Deployment notes](#deployment-notes)

## Features

**Attendees (role `USER`)**
- Register and log in (JWT).
- Browse upcoming events with pagination.
- Search and filter by name, venue, category, date range and price range. Filters are kept in the URL, so links can be shared.
- Book any number of tickets with a quantity stepper and a live total. The Book button is disabled when an event is sold out or has started.
- "My bookings" page with a status pill and a Cancel button (with confirmation) on bookings that can still be cancelled.

**Admins (role `ADMIN`)**
- Create, edit and delete events.
- Add seats to an event.
- Admin pages are hidden from normal users (a 403 page is shown) and protected on the server.

**Design**
- Black and neon green theme, responsive from phone to desktop, keyboard accessible dialogs (Esc, focus trap), status always shown as text and not only as color.

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Node.js, TypeScript (strict), Express, Mongoose |
| Database | MongoDB (a real database, not in-memory) |
| Auth | JWT (HS256, 1 hour), bcrypt (cost 10) |
| Validation | zod (request bodies, query strings, environment) |
| Security | helmet, CORS allow-list, rate limiting on `/api/auth` |
| Backend tests | Jest, ts-jest, Supertest |
| Frontend | React, TypeScript, Vite, Tailwind CSS 3 |
| Frontend data | TanStack Query, React Router, React Hook Form + zod, axios |
| Frontend tests | Vitest, React Testing Library, MSW |

The backend uses a layered design: `routes -> controllers -> services -> repositories`. Controllers only handle HTTP, services hold business rules, repositories hold all database access. Dependencies are injected through constructors so services can be unit tested with mocked repositories.

## Prerequisites

- Node.js 20 or newer
- npm
- MongoDB running locally (or a MongoDB Atlas URI). Docker option:
  ```bash
  docker run -d -p 27017:27017 --name mongo mongo:7
  ```

## Backend setup

```bash
cd backend
npm install
cp .env.example .env      # then edit the values (see below)
npm run seed              # creates the admin user and 12 sample events
npm run dev               # http://localhost:5000
```

Health check: `http://localhost:5000/api/health` should return `{"status":"ok"}`.

`npm run seed` is idempotent. Running it again does not create duplicates.

Other scripts: `npm run build`, `npm start`, `npm test`, `npm run test:coverage`, `npm run test:report`.

## Frontend setup

```bash
cd frontend
npm install
cp .env.example .env
npm run dev               # http://localhost:5173
```

Log in as a normal user by registering at `/register`. To use the admin screens, log in with the `ADMIN_EMAIL` and `ADMIN_PASSWORD` from the backend `.env` (created by `npm run seed`).

Other scripts: `npm run build`, `npm run preview`, `npm test`, `npm run test:coverage`, `npm run test:report`.

## Environment variables

**`backend/.env`**

| Variable | Description | Example |
|---|---|---|
| `MONGO_URI` | Development database | `mongodb://127.0.0.1:27017/ticketnest` |
| `MONGO_URI_TEST` | Separate database used only by tests. It is wiped between tests, so never point it at real data. | `mongodb://127.0.0.1:27017/ticketnest_test` |
| `JWT_SECRET` | At least 16 characters. The server refuses to start otherwise. | a long random string |
| `PORT` | API port (default 5000) | `5000` |
| `CORS_ORIGIN` | Allowed frontend origin (default `http://localhost:5173`) | `http://localhost:5173` |
| `ADMIN_EMAIL` | Admin account created by the seed | `admin@ticketnest.com` |
| `ADMIN_PASSWORD` | Admin password used by the seed | choose your own |

Environment variables are validated at startup (zod), and every problem is reported at once.

**`frontend/.env`**

| Variable | Description | Example |
|---|---|---|
| `VITE_API_URL` | Base URL of the API | `http://localhost:5000/api` |

## Running tests

```bash
# backend (needs MongoDB reachable through MONGO_URI_TEST)
cd backend
npm test
npm run test:coverage      # fails if services or repositories fall below 90% lines/branches
npm run test:report        # writes reports/junit.xml and reports/coverage/index.html

# frontend
cd frontend
npm test
npm run test:coverage      # enforces 75% thresholds
npm run test:report
```

Backend integration tests run serially (`maxWorkers: 1`) because they share one test database.

## API reference

Base path `/api`. All bodies are JSON. Every error has the same shape:

```json
{ "error": { "code": "EVENT_CODE_EXISTS", "message": "Human readable message", "details": [] } }
```

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/api/health` | Public | Health check |
| POST | `/api/auth/register` | Public | Create an account. The role is always `USER`. |
| POST | `/api/auth/login` | Public | Log in and receive `{ user, token }` |
| POST | `/api/events` | Admin | Create an event |
| GET | `/api/events` | Logged in | Upcoming events, sorted by start time, paginated (`page`, `pageSize` max 50) |
| GET | `/api/events/search` | Logged in | Filters: `q`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, `maxPrice`, plus paging |
| PUT | `/api/events/:id` | Admin | Partial update. Seats cannot be changed here. |
| DELETE | `/api/events/:id` | Admin | Delete. Blocked while confirmed bookings exist. |
| POST | `/api/events/:id/book` | Logged in | Book tickets: `{ "tickets": 2 }` |
| POST | `/api/events/:id/add-seats` | Admin | Add seats: `{ "seats": 50 }` (1 to 100000) |
| GET | `/api/bookings/me` | Logged in | The user's bookings, newest first, with a `cancellable` flag |
| POST | `/api/bookings/:id/cancel` | Owner only | Cancel a booking |

Send the token as `Authorization: Bearer <token>`. Prices are in currency units (for example `49.99`) in the API and stored as integer cents in the database.

Notable error codes: `VALIDATION_ERROR`, `UNAUTHORIZED` (401), `FORBIDDEN` (403), `EMAIL_EXISTS`, `INVALID_CREDENTIALS`, `EVENT_CODE_EXISTS`, `EVENT_NOT_FOUND`, `INVALID_TICKET_COUNT`, `INSUFFICIENT_SEATS`, `EVENT_ALREADY_STARTED`, `INVALID_SEAT_COUNT`, `BOOKING_NOT_FOUND`, `NOT_BOOKING_OWNER`, `BOOKING_ALREADY_CANCELLED`, `EVENT_HAS_ACTIVE_BOOKINGS`, `RATE_LIMITED` (429).

## Business rules

- **Unique event code.** Codes are normalised to uppercase. A duplicate on create or update returns `409 EVENT_CODE_EXISTS` (an event may keep its own code).
- **Ticket count.** Must be a whole number of at least 1 and no more than the seats available. Strings, decimals, zero and negatives are rejected and seats never change.
- **No overbooking.** Seats are reserved with one atomic conditional update (`seatsAvailable >= n` and `startsAt > now`, then decrement). An integration test fires 10 parallel bookings at an event with 5 seats and expects exactly 5 successes.
- **No past events.** Started events cannot be booked.
- **Booking record.** Stores user, event, tickets, total price (price at booking time multiplied by tickets), booking time and status.
- **Cancellation.** Only the owner (admins get no override), only before the event starts. The booking is flipped from `CONFIRMED` to `CANCELLED` atomically, and only then are seats returned, so cancelling twice never restores seats twice.
- **Delete protection.** An event with confirmed bookings cannot be deleted.

## Screenshots

| Login | Register |
|---|---|
| ![Login](docs/screenshots/login.png) | ![Register](docs/screenshots/register.png) |

### Events dashboard
![Dashboard](docs/screenshots/dashboard.png)

### Search and filters
![Filters](docs/screenshots/filters.png)

### My bookings
![My bookings](docs/screenshots/my-bookings.png)

### Admin: manage events
![Admin](docs/screenshots/admin-event.png)

### Mobile view
![Mobile view](docs/screenshots/mobile-view.png)

## Test report

Results from the last full runs on my machine. Re-run `npm run test:report` in each folder to reproduce them. The JUnit XML and HTML coverage reports are written to each project's `reports/` folder (git-ignored).

### Backend (Jest)

```
Test Suites: 27 passed, 27 total
Tests:       239 passed, 239 total

Statements : 95.52%
Branches   : 93.23%
Functions  : 96.73%
Lines      : 96.59%

src/services      lines 97.54%, branches 92.45%   (threshold 90%)
src/repositories  lines 100%,   branches 97.43%   (threshold 90%)
```

### Frontend (Vitest)

```
Test Files  14 passed (14)
Tests       149 passed (149)

Statements : 94.74%
Branches   : 92.8%
Functions  : 94.83%
Lines      : 95.7%                                   (threshold 75%)
```

> Before submitting, re-run both reports and paste the final terminal summary here if the numbers changed.

## My AI Usage

> This section is a draft based on how I actually worked. Edit it so it is in your own words.

**Tool used:** Claude (Anthropic), in a single long chat conversation. The full unedited chat export is in the `prompts/` folder.

**How I used it**
- Planning: turning the kata into a feature list, choosing the architecture (layered backend, MongoDB with atomic updates instead of transactions) and the black and neon green UI direction.
- Test-first workflow: for each feature the assistant drafted the failing tests first (Red). I ran them and committed them as `test:` commits, then the assistant drafted the implementation (Green), which I ran and committed as `feat:` commits, followed by small `refactor:` commits.
- Debugging, with real output pasted back into the chat. Examples: the jsdom CORS preflight failure in frontend tests, the missing `matchMedia` stub for the toast library, a login redirect bug found by a test (the saved destination was ignored), a race in a modal test, MongoDB DNS errors in the test environment, and a real browser CORS error that tests could not catch.
- Layout fixes, for example making the filters collapse on mobile.

**Where I stayed in control**
- I ran every test and command myself and committed each step.
- I reviewed the generated code, especially seat reservation, the cancel guard, validation and the auth flow.
- Every commit that used AI carries a `Co-authored-by` trailer.

**Mistakes made along the way (being honest)**
- Some code was pasted into the wrong file (a test helper ended up in `AppRoutes.tsx`, shell commands ended up in `vite.config.ts`).
- Several test files from the events dashboard step were missed, so those tests were committed after the implementation. The commit message says so.
- A few generated tests had wrong test data (duplicate text matches) and needed small fixes.

**Reflection**
- *(Write your own thoughts here: what it sped up, what you had to double check, what you learned about TDD with AI, and what you would do differently.)*

## Known limitations

- **No multi-document transactions.** I used a standalone MongoDB, which does not support transactions. Booking and cancellation each rely on a single atomic update, but two writes in sequence (cancel then restore seats, or check then delete an event) have a very small window where a crash between them leaves inconsistent data. A replica set with transactions would remove this.
- **Admin table shows upcoming events only** (up to 50), because the events API returns upcoming events only.
- **Seat selection and payments are out of scope.** Only ticket quantities are supported, and `totalPrice` is recorded for future payment integration.
- Tokens are stored in `localStorage`, which is simple but exposed to XSS. An httpOnly cookie would be stronger.

## Deployment notes

The app has not been deployed. A possible setup: MongoDB Atlas for the database, a Node host (Render or Railway) for `backend`, and Vercel or Netlify for `frontend`. Set `VITE_API_URL` to the deployed API URL and `CORS_ORIGIN` on the backend to the deployed frontend origin.

## Repository layout

```
backend/    Express + TypeScript API, Jest tests
frontend/   React + Vite SPA, Vitest tests
docs/       screenshots
prompts/    unedited AI chat history
```