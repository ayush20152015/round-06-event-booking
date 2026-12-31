# Booking API

## Overview

Theatres sell tickets through this service. A visitor picks seats, which are held for ten minutes while they pay.
Confirming turns the hold into a booking with a ticket. Popular events sell out within minutes, with many people
clicking on the same seats at the same time.

The repositories imitate a remote database: every call takes a moment and returns copies. Data is lost on restart.
Users are signed in by an API gateway in front of this service, which passes their id in the `X-User-Id` header.

## What already works

- Creating and listing events
- Reserving, confirming and cancelling when one person at a time uses the service

## Required changes

1. **No double booking.** A seat belongs to at most one active reservation, however many requests arrive together.
2. **Expiry.** Holds must end on time, and their seats must become available without anybody doing anything.
3. **Cancellation.** Follow the rules below.
4. **Seat map.** The numbers must always agree with the reservations.

You may assume that the service runs as a single process. Requests for different events shouldn't have to wait for
each other.

## Bug reports

**BOOK-601: Two visitors with the same seat.** Both have a ticket for A12. It only happens when sales for a popular
event open.

**BOOK-604: Sold out, but half empty.** Seats that were held and never paid for don't come back.

**BOOK-606: Paid too late, got the seat anyway.** Somebody confirmed after their ten minutes. The seat had already
been sold to another visitor.

**BOOK-607: My seat disappeared.** A visitor's held seat became available again and was sold. The logs show that a
different person cancelled an old reservation shortly before.

**BOOK-609: Cancelled an hour before the show.** Bookings should be final during the last 24 hours.

**BOOK-611: Ten seats for one person.** The limit of six can be avoided by reserving several times.

**BOOK-613: Confirmed without a ticket.** The ticketing system was down for a few minutes. Bookings made in that
time are confirmed, but have no ticket.

**BOOK-614: Two tickets for one booking.** An impatient visitor clicked "Confirm" twice.

**BOOK-616: Wrong number of free seats.** The seat map shows more free seats than can be reserved.

## API

Errors look like `{ "error": { "code": "SEATS_UNAVAILABLE", "message": "..." } }`.

| Method and path | Purpose | Success |
|---|---|---|
| `POST /api/events` | Create an event | `201` and the event |
| `GET /api/events` | List events | `200` and `{ "data": [event] }` |
| `GET /api/events/:id` | Get an event | `200` |
| `GET /api/events/:id/seats` | Seat map | `200` |
| `POST /api/events/:id/reservations` | Hold seats | `201` and the reservation |
| `GET /api/reservations/:id` | Get a reservation | `200` |
| `POST /api/reservations/:id/confirm` | Turn a hold into a booking | `200` and the reservation |
| `POST /api/reservations/:id/cancel` | Cancel a hold or booking | `200` and the reservation |

The last four need `X-User-Id`.

| Status | Code | When |
|---|---|---|
| `400` | `VALIDATION_ERROR` | Invalid input, or a seat that doesn't exist |
| `401` | `UNAUTHORIZED` | No `X-User-Id` |
| `403` | `FORBIDDEN` | Somebody else's reservation |
| `404` | `NOT_FOUND` | Unknown event or reservation |
| `409` | `SEATS_UNAVAILABLE` | At least one seat is held or booked |
| `409` | `SEAT_LIMIT_REACHED` | More than six seats for one person |
| `409` | `EVENT_STARTED` | Reserving after the start |
| `409` | `INVALID_STATE` | Confirming something that isn't a hold, or cancelling twice |
| `409` | `CANCELLATION_CLOSED` | Cancelling a booking too late |
| `410` | `RESERVATION_EXPIRED` | Confirming or cancelling an expired hold |
| `502` | `TICKETING_UNAVAILABLE` | The ticketing system failed |

Create an event:

```json
{ "name": "Jazz Night", "startsAt": "2025-06-11T18:00:00.000Z", "rows": 2, "seatsPerRow": 5, "pricePerSeat": 1500 }
```

Reserve with `{ "seats": ["A1", "A2"] }`. Reservation:

```json
{
  "id": "res_1", "eventId": "event_1", "userId": "asha", "seats": ["A1", "A2"], "total": 3000, "status": "held",
  "ticketCode": null, "createdAt": "2025-06-01T10:00:00.000Z", "expiresAt": "2025-06-01T10:10:00.000Z"
}
```

Seat map. A seat is `available`, `held` or `booked`:

```json
{ "eventId": "event_1", "available": 8, "held": 1, "booked": 1, "seats": [{ "label": "A1", "status": "booked" }] }
```

## Business rules

- `rows` is 1 to 26 and `seatsPerRow` 1 to 50. The first row is A, and its first seat is A1. Labels are
  case-sensitive. An event starts in the future when it is created.
- A selection has at least one seat and no repeats. It is reserved completely or not at all.
- One person can have at most six seats per event, counting their holds and bookings.
- A hold lasts ten minutes. One made at 10:00:00 can be confirmed until 10:09:59.999 and has expired at 10:10:00.
- Reservation status: `held` → `confirmed` or `cancelled`, `confirmed` → `cancelled`. A hold that runs out reads
  `expired`. `cancelled` and `expired` are final. A confirmed booking doesn't expire.
- A reservation is `confirmed` only once its ticket was issued, and exactly one ticket is issued for it. If the
  ticketing system fails, the hold stays as it was and can be confirmed again until it expires.
- A booking can be cancelled up to 24 hours before the start, including exactly 24 hours. A hold can always be
  cancelled.
- Cancelling frees only the seats of that reservation.

`createApp` accepts a `clock` and a `ticketIssuer`. The tests use them, so keep them working.

## Sample cases

[SAMPLE_CASES.md](SAMPLE_CASES.md) shows requests with their expected output. `npm run samples` runs them and shows the difference
between the expected and the received output.

## Running the project

Requires Node.js 20 or newer. Run these from this folder.

```bash
npm install
cp .env.example .env     # optional: only needed to change the port
npm start                # http://localhost:3006
```

```bash
npm test                 # everything
npm run samples          # the sample cases
npm run test:unit
npm run test:integration
npm run test:api
npx jest -t "part of a test name"
npm run lint
```

## What to submit

Suggested time: **75–90 minutes**.

- Resolve every bug report and complete every item under "Required changes". Some of the provided
  tests and sample cases fail today; all of them should pass when you are done.
- The tests and sample cases are examples, not the full specification. This document is the specification,
  and your work is assessed against all of it.
- You don't have to write tests. Leave the provided tests and `samples/` as they are.
- Keep what already works working, and keep the documented endpoints, status codes and the exports
  that the existing tests use.
- Leave your finished work in this folder. No build step or packaging is needed.
