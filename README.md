# Matinee: Event Ticket Booking System

[![CI](https://github.com/Madhav064/event-ticket-booking/actions/workflows/ci.yml/badge.svg)](https://github.com/Madhav064/event-ticket-booking/actions/workflows/ci.yml)

Matinee is a full-stack app for finding events and booking tickets. Visitors register, search the
programme, book and cancel. Admins run a box office where they add, edit, restock and delete events.

**Live demo:** https://matinee-tickets.vercel.app. Choose "Try as user" or "Try as admin" to look around
with one click, or register your own account. The demo data is shared, so please put back anything you
change.

![The events page, where every event is a ticket coloured by category](docs/screenshots/events.png)

**Stack:** Node.js, TypeScript, Express, PostgreSQL with Drizzle, React, Tailwind CSS, Vitest and
Playwright.

**Contents:** [Run it](#run-it) · [Screenshots](#screenshots) · [API](#api) ·
[Business rules](#how-the-business-rules-are-enforced) · [Structure](#structure) ·
[Tests](#tests) · [Decisions](#decisions-the-brief-left-open) · [My AI Usage](#my-ai-usage)

## Run it

You need [Node.js](https://nodejs.org) 22 or newer. You do **not** need to install a database: by
default the backend runs embedded PostgreSQL ([PGlite](https://pglite.dev)) and saves its data to
`backend/.data`.

```bash
git clone https://github.com/Madhav064/event-ticket-booking.git
cd event-ticket-booking
npm install
npm run setup   # creates the database, the demo logins and 12 events
npm run dev     # starts the backend on :4000 and the frontend on :5173
```

Open http://localhost:5173 and log in with a demo account, or register your own:

| Role  | Email                   | Password        |
| ----- | ----------------------- | --------------- |
| Admin | `admin@matinee.example` | `matinee-admin` |
| User  | `asha@matinee.example`  | `matinee-demo`  |

Registering always creates a regular user. Admins come only from the seed, so nobody can promote
themselves.

To start the two parts separately, use `npm run dev -w backend` and `npm run dev -w frontend`.

### Use a PostgreSQL server instead

Copy `backend/.env.example` to `backend/.env`, set `DATABASE_URL` to a `postgres://` address and run
`npm run setup` again. Nothing else changes, because PGlite is PostgreSQL and uses the same
migrations.

| Variable       | Default           | Purpose                                                   |
| -------------- | ----------------- | --------------------------------------------------------- |
| `DATABASE_URL` | `./.data/matinee` | A `postgres://` address, or a folder for embedded storage |
| `JWT_SECRET`   | development only  | Signs tokens. Production needs one of 32+ characters      |
| `API_PORT`     | `4000`            | Port of the backend                                       |

With `NODE_ENV=production` the backend refuses to start unless the first two are set.

### The live demo

Vercel serves the built frontend and runs the same Express app as one function ([`api/index.ts`](api/index.ts)),
connected to a Supabase PostgreSQL database in the same region. Every push to `main` deploys it. The
build sets `VITE_DEMO_LOGINS=true`, which adds the one-click demo logins to the login page.

## Screenshots

| Booking tickets                                                             | My bookings                                                               |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| ![Choosing two tickets, with the total shown](docs/screenshots/booking.png) | ![One active and one cancelled booking](docs/screenshots/my-bookings.png) |

| Search and filters                                                 | Login                                                     |
| ------------------------------------------------------------------ | --------------------------------------------------------- |
| ![Events filtered by venue and price](docs/screenshots/search.png) | ![The login form on a ticket](docs/screenshots/login.png) |

| Box office (admin)                                                   | Editing an event (admin)                          |
| -------------------------------------------------------------------- | ------------------------------------------------- |
| ![Table of all events with actions](docs/screenshots/box-office.png) | ![The edit form](docs/screenshots/edit-event.png) |

<details>
<summary>On a phone</summary>
<img src="docs/screenshots/events-mobile.png" width="320" alt="The events page on a phone">
</details>

## API

All endpoints except register and login need an `Authorization: Bearer <token>` header.

| Method and path                  | Who       | What it does                                                               |
| -------------------------------- | --------- | -------------------------------------------------------------------------- |
| `POST /api/auth/register`        | anyone    | Creates an account, returns the user and a token                           |
| `POST /api/auth/login`           | anyone    | Returns the user and a token                                               |
| `GET /api/events`                | logged in | Lists upcoming events, soonest first                                       |
| `GET /api/events/search`         | logged in | Filters: `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` |
| `POST /api/events`               | admin     | Adds an event                                                              |
| `PUT /api/events/:id`            | admin     | Updates the fields you send                                                |
| `DELETE /api/events/:id`         | admin     | Deletes an event                                                           |
| `POST /api/events/:id/add-seats` | admin     | `{ "seats": 50 }`                                                          |
| `POST /api/events/:id/book`      | logged in | `{ "tickets": 2 }`                                                         |
| `GET /api/bookings/me`           | logged in | Lists your bookings, newest first                                          |
| `POST /api/bookings/:id/cancel`  | its owner | Cancels a booking and returns its seats                                    |

An event looks like this. Prices are in rupees and times are ISO 8601 with a time zone.

```json
{
  "code": "CONC-11",
  "name": "Monsoon Static",
  "venue": "Siri Fort Auditorium, Delhi",
  "category": "concert",
  "startsAt": "2030-07-01T14:00:00.000Z",
  "price": 1499,
  "seatsAvailable": 180
}
```

Categories are `concert`, `conference`, `sports`, `theatre` and `comedy`.

Every error has the same shape. `details` appears for validation errors and names each bad field.

```json
{ "error": { "code": "NOT_ENOUGH_SEATS", "message": "Only 3 seats are left" } }
```

| Status | Meaning                                                                               |
| ------ | ------------------------------------------------------------------------------------- |
| 400    | The request is invalid                                                                |
| 401    | Not logged in, or wrong email or password                                             |
| 403    | Logged in, but not allowed                                                            |
| 404    | No such event or booking                                                              |
| 409    | The rules forbid it: code taken, not enough seats, already started, already cancelled |
| 413    | The request body is too large                                                         |
| 415    | The request body is not in an encoding the API can read                               |

## How the business rules are enforced

- **No overselling.** [`BookingService.book`](backend/src/modules/bookings/booking.service.ts) locks
  the event's row, checks the rules and writes the booking in one transaction. Simultaneous bookings
  queue up, and each one sees the seats the previous one left. A database constraint also forbids
  negative seats.
- **Unique event codes.** A unique index decides, not a look-up beforehand, so two simultaneous
  requests cannot both pass. Codes are stored in capitals, so `rock-01` and `ROCK-01` are the same.
- **No double refunds.** Cancelling locks the booking first. Five simultaneous cancellations return
  the seats once.
- **The price you paid stays.** A booking stores its total, so later price changes do not affect it.
- **Exact money.** Amounts are stored as whole paise and never as fractions of a rupee.
- **No past events.** The clock is injected into the services, so tests can check the exact moment an
  event starts.

## Structure

```
backend/src
  app.ts            builds the object graph and mounts the routes
  middleware/       authentication, admin check, error handling
  modules/          auth, events and bookings, each split into
    *.routes.ts       HTTP: parse the request, pick the status code
    *.schemas.ts      what valid input looks like
    *.service.ts      the business rules
    *.repository.ts   SQL
    *.view.ts         what the API returns
  db/               schema, connection, transactions, seed
backend/drizzle     SQL migrations
frontend/src
  api/              typed client for the backend
  auth/ events/ bookings/ admin/    one folder per feature
  components/ lib/  shared pieces
e2e/                browser journeys and the screenshot script
api/                entry point for Vercel
```

Services receive their repositories, transaction runner and clock through the constructor, and throw
errors that know nothing about Express. That keeps the rules readable on their own and lets tests
control time.

## Tests

```bash
npm test              # backend and frontend
npm run test:e2e      # browser journeys, needs Google Chrome installed
npm run test:report   # runs everything and rewrites docs/test-report.md
npm run screenshots   # retakes the pictures above
```

**[Read the test report](docs/test-report.md):** 199 tests, with 98% line coverage on the backend and
99% on the frontend.

- **Backend:** 135 tests, nearly all of them sending real HTTP requests to the app on a real
  PostgreSQL. There are no mocked repositories, so constraints, locks and migrations are tested too.
- **Frontend:** 62 tests that use the app the way a person does, by label and role, with the network
  stubbed.
- **Browser:** 2 journeys through the real frontend and backend together.

Embedded PostgreSQL has a single connection, so it cannot prove that locking works. CI therefore runs
the backend suite a second time on a PostgreSQL server, where requests really do overlap. To do the
same locally, set `TEST_DATABASE_URL` to an **empty** database. The tests erase its tables.

The history follows red, green, refactor. Commits marked `(red)` add failing tests, and the matching
`(green)` commit makes them pass.

## Decisions the brief left open

| Question                                           | Decision                                                                                                                                                                            |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| What happens to bookings when an event is deleted? | An event cannot be deleted while people hold tickets for it, because only they may cancel. Otherwise it is hidden but kept, so booking history survives and its code can be reused. |
| Can `PUT` change the seats?                        | No, it answers 400 and points to `add-seats`. An admin saving a form opened before the latest bookings would otherwise put sold seats back on sale.                                 |
| Does search find past events?                      | Yes, unlike the upcoming list. The frontend leaves them out unless you tick "Include past events".                                                                                  |
| Can an admin cancel someone's booking?             | No. The brief says only the person who made it can.                                                                                                                                 |

### What I would do next

- Limit login attempts. Nothing slows down password guessing today.
- Load long event lists in pages.
- Email people when an event they booked moves to another date.
- Let a login be revoked early. A token currently stays valid for 12 hours, even after logging out.

## My AI Usage

I built this project with an AI agent, and it wrote most of what is here. The full, unsummarised chat
history is in [`prompts/`](prompts), and commits made with AI name it as a co-author.

### Which tools I used

**Claude Code** (Anthropic), running the Claude Opus 5.5 model in the desktop app. I used no other AI
tool.

### How I used it

- **Planning.** I gave it the brief and my goal. It proposed the stack, the structure and answers to
  the questions the brief leaves open, which are listed under
  [Decisions](#decisions-the-brief-left-open).
- **Writing code and tests.** It wrote the backend, the frontend and the tests in small cycles. For
  each feature it wrote tests, ran them to see them fail, committed, and only then implemented.
- **Design.** It proposed the idea of showing every event as a printed ticket and built it.
- **Checking.** It ran the app in a real browser, took the screenshots and set up CI.
- **Reviewing.** Once everything worked, I asked it to review the whole project and propose changes before
  making any. It proposed ten, and I chose five.
- **Documentation.** It drafted this README, including this section.

I decided what it was allowed to do outside my computer: publish the repository, deploy a live demo,
and credit AI in the commits as the brief asks.

### How it affected the work

- **Tests first made AI output checkable.** Most features and fixes started with a test that failed. In
  one case the agent removed the database lock on purpose, to prove that the test for
  simultaneous bookings really catches overselling.
- **Running the app found what unit tests missed.** Every test passed while the app could not log in:
  the backend and the frontend had picked the same port. It only showed up in the browser.
- **The agent's own tests had mistakes too.** One used an invalid date, and one assumed a date format
  that differs between Node versions. A failing test is not automatically right.
- **Passing tests did not mean finished.** The review found requests that crashed with a 500 error and a
  login that revealed, by how long it took, which emails had an account. All tests passed at the time.
- **Speed moves the work to review.** A whole application in a day is a lot of code to understand, and
  being able to explain it is my responsibility, not the tool's.
