# TicketNest: Event Ticket Booking System

TicketNest is a full-stack web application for browsing events and booking tickets. Attendees can register, search and filter upcoming events, book a chosen number of tickets, and cancel bookings. Admins can create, edit and delete events and add seats.

It was built for the Incubyte TDD Kata (Event Ticket Booking System). The backend was developed using the Red, Green, Refactor approach.

## Live Demo

| Component | URL |
|---|---|
| Live Application | [Open TicketNest](https://ticket-booking-system-eight-chi.vercel.app) |
| Backend API | [Render Backend](https://ticketnest-backend.onrender.com) |
| Health Check | [API Health Status](https://ticketnest-backend.onrender.com/api/health) |

The backend is hosted on Render's free tier. The first request after a period of inactivity may take longer because of a cold start.

## Table of Contents

1. [Features](#features)
2. [Tech Stack](#tech-stack)
3. [Architecture](#architecture)
4. [Prerequisites](#prerequisites)
5. [Backend Setup](#backend-setup)
6. [Frontend Setup](#frontend-setup)
7. [Environment Variables](#environment-variables)
8. [Running Tests](#running-tests)
9. [API Reference](#api-reference)
10. [Business Rules](#business-rules)
11. [Screenshots](#screenshots)
12. [Test Report](#test-report)
13. [My AI Usage](#my-ai-usage)
14. [Known Limitations](#known-limitations)
15. [Deployment](#deployment)
16. [Repository Layout](#repository-layout)

## Features

### Attendees (USER)

- Register and log in using JWT authentication.
- Browse upcoming events with pagination.
- Search events by name and venue.
- Filter events by category, date range and price range.
- Filters are synchronized with the URL.
- Book multiple tickets with a quantity selector and live price calculation.
- View available seats for each event.
- Booking is disabled when an event is sold out or has already started.
- View personal booking history.
- Cancel eligible bookings with confirmation.
- Automatically restore available seats after cancellation.

### Admins (ADMIN)

- Create new events.
- Edit existing events.
- Delete events without active bookings.
- Add additional seats to events.
- Access protected admin pages.
- Role-based authorization is enforced on the backend.

### Design

- Modern black and neon green theme.
- Responsive layout for mobile, tablet and desktop.
- Accessible dialogs with keyboard navigation.
- Loading states and error messages.
- Confirmation dialogs for important actions.
- Booking status displayed using text and colors.

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Node.js, TypeScript, Express |
| Database | MongoDB, Mongoose |
| Authentication | JWT (HS256, 1 hour), bcrypt |
| Validation | Zod |
| Security | Helmet, CORS, Express Rate Limit |
| Backend Testing | Jest, ts-jest, Supertest |
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS 3 |
| State and Data Management | TanStack Query |
| Routing | React Router |
| Forms | React Hook Form, Zod |
| HTTP Client | Axios |
| Frontend Testing | Vitest, React Testing Library, MSW |
| Frontend Hosting | Vercel |
| Backend Hosting | Render |
| Database Hosting | MongoDB Atlas |
| Version Control | Git, GitHub |

## Architecture

The backend follows a layered architecture:

```text
Client (React)
      |
      v
REST API (Express)
      |
      v
Routes
      |
      v
Controllers
      |
      v
Services
      |
      v
Repositories
      |
      v
MongoDB
```

- Routes define API endpoints and middleware.
- Controllers handle HTTP requests and responses.
- Services contain business logic.
- Repositories handle database operations.
- Models define database schemas.
- Middleware handles authentication, authorization, rate limiting and errors.

Dependencies are injected through constructors, allowing services to be unit tested using mocked repositories.

This separation improves maintainability, testability and readability.

## Prerequisites

- Node.js 22.x (a recent supported patch version).
- npm.
- Git.
- MongoDB running locally or a MongoDB Atlas connection string.

MongoDB can also be started using Docker:

```bash
docker run -d -p 27017:27017 --name mongo mongo:7
```

## Backend Setup

Clone the repository:

```bash
git clone https://github.com/aditya-jain17/Ticket-booking-system.git
```

Navigate to the project:

```bash
cd Ticket-booking-system
```

Install backend dependencies:

```bash
cd backend
npm ci
```

Create a `.env` file using `.env.example`.

For Linux or macOS:

```bash
cp .env.example .env
```

For Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Configure the environment variables before continuing.

Seed the database:

```bash
npm run seed
```

This creates an admin account and sample events.

The seed script is idempotent, meaning running it multiple times does not create duplicate seed records.

Start the development server:

```bash
npm run dev
```

Backend URL:

```text
http://localhost:5000
```

Health check:

```text
http://localhost:5000/api/health
```

Expected response:

```json
{
  "status": "ok"
}
```

### Other Backend Commands

```bash
npm run build
npm start
npm test
npm run test:watch
npm run test:coverage
npm run test:report
```

## Frontend Setup

Open another terminal from the project root:

```bash
cd frontend
npm ci
```

Create the frontend `.env` file using `.env.example`.

For Linux or macOS:

```bash
cp .env.example .env
```

For Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Start the frontend:

```bash
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

Register a new account to access the application as a normal user.

To access the admin dashboard locally, log in using the admin credentials configured in the backend `.env` file and created through the seed script.

### Other Frontend Commands

```bash
npm run build
npm run preview
npm test
npm run test:coverage
npm run test:report
```

## Environment Variables

### Backend

Create `backend/.env` with the following variables:

| Variable | Description | Example |
|---|---|---|
| MONGO_URI | Application database connection | mongodb://127.0.0.1:27017/ticketnest |
| MONGO_URI_TEST | Separate test database | mongodb://127.0.0.1:27017/ticketnest_test |
| JWT_SECRET | Secret used to sign JWT tokens | A long random secret |
| PORT | Backend server port | 5000 |
| NODE_ENV | Application environment | development |
| CORS_ORIGIN | Allowed frontend origin | http://localhost:5173 |
| ADMIN_EMAIL | Admin account email | admin@example.com |
| ADMIN_PASSWORD | Admin account password | Choose a strong password |

The JWT secret must contain at least 16 characters.

Required server environment variables are validated at startup using Zod. Invalid configuration prevents the server from starting.

Generate a secure JWT secret using:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Never commit actual `.env` files, database credentials or JWT secrets.

The test database must be separate from the application database because automated tests clear test data.

### Frontend

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

For production:

```env
VITE_API_URL=https://ticketnest-backend.onrender.com/api
```

## Running Tests

The project includes unit tests and integration tests for the backend and component and integration tests for the frontend.

### Backend Tests

From the project root:

```bash
cd backend
npm test
```

Run coverage:

```bash
npm run test:coverage
```

Generate test reports:

```bash
npm run test:report
```

Backend integration tests run serially because they share a dedicated test database.

Services and repositories enforce a minimum threshold of 90% line and branch coverage.

### Frontend Tests

From the backend directory:

```bash
cd ../frontend
npm test
```

Run coverage:

```bash
npm run test:coverage
```

Generate test reports:

```bash
npm run test:report
```

Frontend coverage thresholds are set to 75%.

Test reports and coverage reports are generated in the respective project's `reports/` directory and are excluded from Git.

## API Reference

Local base URL:

```text
http://localhost:5000/api
```

Production base URL:

```text
https://ticketnest-backend.onrender.com/api
```

All request bodies are JSON.

Protected endpoints require a JWT token:

```http
Authorization: Bearer <token>
```

### API Endpoints

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | /api/health | Public | Health check |
| POST | /api/auth/register | Public | Register a user |
| POST | /api/auth/login | Public | Authenticate a user |
| POST | /api/events | Admin | Create an event |
| GET | /api/events | Authenticated | List upcoming events |
| GET | /api/events/search | Authenticated | Search and filter events |
| PUT | /api/events/:id | Admin | Update an event |
| DELETE | /api/events/:id | Admin | Delete an event |
| POST | /api/events/:id/book | Authenticated | Book tickets |
| POST | /api/events/:id/add-seats | Admin | Add available seats |
| GET | /api/bookings/me | Authenticated | View personal bookings |
| POST | /api/bookings/:id/cancel | Booking owner | Cancel a booking |

### Search Parameters

The event search API supports:

- q
- venue
- category
- dateFrom
- dateTo
- minPrice
- maxPrice
- page
- pageSize

The maximum page size is 50.

### Booking Request Example

```json
{
  "tickets": 2
}
```

### Add Seats Request Example

```json
{
  "seats": 50
}
```

### Error Response Format

```json
{
  "error": {
    "code": "EVENT_CODE_EXISTS",
    "message": "Human readable message",
    "details": []
  }
}
```

### Common Error Codes

- VALIDATION_ERROR
- UNAUTHORIZED
- FORBIDDEN
- EMAIL_EXISTS
- INVALID_CREDENTIALS
- EVENT_CODE_EXISTS
- EVENT_NOT_FOUND
- INVALID_TICKET_COUNT
- INSUFFICIENT_SEATS
- EVENT_ALREADY_STARTED
- INVALID_SEAT_COUNT
- BOOKING_NOT_FOUND
- NOT_BOOKING_OWNER
- BOOKING_ALREADY_CANCELLED
- EVENT_HAS_ACTIVE_BOOKINGS
- RATE_LIMITED

Prices are represented in currency units in API responses and stored as integer cents in the database to avoid floating-point calculation issues.

## Business Rules

### Unique Event Code

Event codes are normalized to uppercase. Duplicate event codes are rejected with a conflict response.

### Ticket Quantity

Ticket quantity must be a positive whole number and must not exceed available seats.

Invalid quantities are rejected without modifying seat availability.

### Prevent Overbooking

Seat reservation uses an atomic conditional database update.

The update checks whether sufficient seats are available and whether the event has not started before reducing the available seats.

An integration test executes 10 parallel booking requests against an event with 5 available seats and expects exactly 5 successful bookings.

### Event Availability

Events that have already started cannot be booked.

### Booking Records

Each booking stores:

- User reference.
- Event reference.
- Number of tickets.
- Total booking price.
- Booking time.
- Booking status.

### Booking Cancellation

Only the booking owner can cancel a booking before the event starts.

The booking status is changed atomically from CONFIRMED to CANCELLED before restoring seats.

This prevents duplicate cancellation requests from restoring seats multiple times.

### Event Deletion

Events with confirmed bookings cannot be deleted.

Cancelled booking records associated with an event are cleaned up when the event is deleted.

## Screenshots

### Authentication

| Login | Register |
|---|---|
| ![Login](docs/screenshots/login.png) | ![Register](docs/screenshots/register.png) |

### Events Dashboard

![Dashboard](docs/screenshots/dashboard.png)

### Search and Filters

![Filters](docs/screenshots/filters.png)

### My Bookings

![My Bookings](docs/screenshots/my-bookings.png)

### Admin Event Management

![Admin Dashboard](docs/screenshots/admin-event.png)

### Mobile View

![Mobile View](docs/screenshots/mobile-view.png)

## Test Report

The following results were recorded during local testing.

### Backend (Jest)

```text
Test Suites: 27 passed, 27 total
Tests:       239 passed, 239 total

Statements : 95.52%
Branches   : 92.59%
Functions  : 96.73%
Lines      : 96.59%
```

### Business Logic Coverage

| Metric | Services | Repositories |
|---|---:|---:|
| Statements | 95.20% | 100% |
| Branches | 92.45% | 97.43% |
| Functions | 100% | 100% |
| Lines | 97.54% | 100% |

The required 90% line and branch coverage thresholds for services and repositories were satisfied.

### Frontend (Vitest)

```text
Test Files : 14 passed
Tests      : 149 passed

Statements : 94.74%
Branches   : 92.80%
Functions  : 94.83%
Lines      : 95.70%
```

### Combined Test Results

| Component | Tests Passed |
|---|---:|
| Backend | 239 |
| Frontend | 149 |
| Total | 388 |

Test reports can be reproduced using `npm run test:report` in the backend and frontend directories.

## My AI Usage

### AI Tools Used

- ChatGPT (OpenAI)
- Claude (Anthropic)

The AI conversations used during project development are documented in the `prompts/` directory through conversation exports or share links, with sensitive information redacted where necessary.

### How I Used AI

I used AI throughout the project as a development assistant for:

- Understanding the assessment requirements.
- Planning the project and selecting the technology stack.
- Designing the layered backend architecture.
- Designing database schemas and relationships.
- Writing unit and integration tests.
- Implementing features using the Red, Green, Refactor approach.
- Developing reusable frontend components.
- Improving responsive layouts and user experience.
- Debugging TypeScript, MongoDB and authentication issues.
- Reviewing code and improving validation.
- Improving test coverage.
- Preparing project documentation.
- Understanding Git commits and AI co-authorship.
- Deploying the backend on Render and frontend on Vercel.
- Debugging production configuration and database connectivity.

### My Involvement

- I selected the technology stack and made project decisions.
- I reviewed generated code before integrating it.
- I ran commands and tests locally and reviewed the results.
- I provided feedback when generated code did not work as expected.
- I managed the Git repository and development commits.
- I manually tested application functionality.
- I reviewed responsive layouts.
- I configured cloud deployment services.
- I tested the deployed application and resolved configuration issues.

### Mistakes and Challenges

- Some generated code was initially pasted into incorrect files.
- Some frontend tests were committed after their implementation rather than before it.
- Some generated tests required corrections because of duplicate test data and asynchronous behavior.
- Some browser-related issues required additional debugging.
- Several Git commits initially had missing or incorrect AI co-author trailers.
- The Vercel installation command was initially configured incorrectly.
- Frontend and backend communication required updating the CORS configuration.
- The deployed backend initially connected to the default MongoDB database because the database name was missing from the connection URI.
- Render's free-tier limitations prevented direct shell access.

These issues were addressed through testing, debugging, configuration changes and reviewing AI-generated suggestions.

### Reflection

Using AI helped me speed up development, understand unfamiliar technologies and debug problems more efficiently.

However, I learned that AI-generated code and suggestions are not always correct and must be reviewed, tested and understood before use.

The TDD approach helped me understand the importance of defining expected behavior before writing implementation code.

I also learned how automated testing, clear requirements, layered architecture and frequent Git commits make development more manageable.

Deploying the application helped me understand environment variables, production configuration, CORS, cloud databases and the differences between local and production environments.

In future projects, I would focus on smaller development cycles, more consistent test-first commits and reviewing generated code before integrating it.

## Known Limitations

- **No multi-document transactions:** The application uses atomic conditional updates to prevent overbooking. However, booking and cancellation involve multiple database operations, which may cause inconsistencies if a failure occurs between operations. MongoDB transactions could improve consistency in future versions.

- **Concurrent event deletion:** Checking for active bookings and deleting an event are separate operations. Additional transactional protection could improve consistency during concurrent requests.

- **Admin event listing:** The admin table currently displays upcoming events only, with a maximum page size of 50.

- **Seat selection:** Individual seat selection is not supported. Users select ticket quantities.

- **Payment integration:** Online payments are outside the scope of this project.

- **Token storage:** JWT tokens are stored in localStorage, which is exposed to potential XSS attacks. Secure HttpOnly cookies could improve token protection.

- **Free-tier hosting:** The backend may experience cold starts after periods of inactivity.

- **Rate limiting:** The current rate limiter uses in-memory storage. A shared store could be introduced for horizontally scaled deployments.

## Deployment

TicketNest is deployed using cloud-based hosting services.

### Deployment Architecture

```text
User
  |
  v
Vercel
React + TypeScript Frontend
  |
  | HTTPS REST API
  v
Render
Node.js + Express Backend
  |
  v
MongoDB Atlas
Persistent Database
```

### Hosting Platforms

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | MongoDB Atlas |
| Source Code | GitHub |

### Backend Deployment (Render)

Recommended configuration:

| Setting | Value |
|---|---|
| Root Directory | backend |
| Runtime | Node.js |
| Node Version | 22.x |
| Branch | main |
| Build Command | npm ci --include=dev && npm run build |
| Start Command | npm start |
| Health Check Path | /api/health |

Environment variables are configured through the Render dashboard.

Required server configuration:

```env
NODE_ENV=production
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
CORS_ORIGIN=https://ticket-booking-system-eight-chi.vercel.app
```

Admin credentials can be configured securely when running the seed script.

Render provides the server port automatically.

Backend URL:

https://ticketnest-backend.onrender.com

### Frontend Deployment (Vercel)

| Setting | Value |
|---|---|
| Root Directory | frontend |
| Framework | Vite |
| Install Command | npm ci |
| Build Command | npm run build |
| Output Directory | dist |

Production environment variable:

```env
VITE_API_URL=https://ticketnest-backend.onrender.com/api
```

Frontend URL:

https://ticket-booking-system-eight-chi.vercel.app

### Database Deployment

MongoDB Atlas provides persistent database storage.

The backend connects to the application database through the MONGO_URI environment variable.

Automated tests use a separate database to avoid modifying application data.

The deployed backend currently uses the existing application database containing sample events.

Database credentials are managed through environment variables and must not be committed to GitHub.

### Deployment Challenges

During deployment, I encountered and resolved:

- Incorrect Vercel installation command configuration.
- Cross-origin communication between frontend and backend.
- MongoDB database selection mismatch.
- Render free-tier shell access limitations.

These challenges helped me understand production environment configuration and cloud application deployment.

## Repository Layout

```text
Ticket-booking-system/
|
|-- backend/
|   |-- src/
|   |   |-- config/
|   |   |-- controllers/
|   |   |-- errors/
|   |   |-- middleware/
|   |   |-- models/
|   |   |-- repositories/
|   |   |-- routes/
|   |   |-- seed/
|   |   |-- services/
|   |   |-- utils/
|   |   |-- validators/
|   |   |-- app.ts
|   |   |-- server.ts
|   |-- tests/
|   |   |-- unit/
|   |   |-- integration/
|   |-- package.json
|   |-- tsconfig.json
|   |-- .env.example
|
|-- frontend/
|   |-- src/
|   |-- package.json
|   |-- .env.example
|
|-- docs/
|   |-- screenshots/
|
|-- prompts/
|   |-- AI conversation logs
|
|-- .gitignore
|-- README.md
```

## Author

Aditya Jain

GitHub: https://github.com/aditya-jain17

Developed as part of the Incubyte TDD Kata: Event Ticket Booking System.