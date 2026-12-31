# Sample cases

Each case starts with a freshly started service. Run them all, or one by its number:

```bash
npm run samples
npm run samples -- 3
```

A response can contain more fields than shown here. Names in angle brackets are values from an earlier response.

## 1. Hold two seats

Two seats at 1500 cost 3000.

**Step 1. Input**

```http
POST /api/events

{
  "name": "Jazz Night",
  "startsAt": "2099-06-11T18:00:00.000Z",
  "rows": 2,
  "seatsPerRow": 5,
  "pricePerSeat": 1500
}
```

**Expected output**

```http
201
```

`<event>` is the `id` of this response.

**Step 2. Input**

```http
POST /api/events/<event>/reservations
X-User-Id: asha

{ "seats": ["A1", "A2"] }
```

**Expected output**

```http
201

{ "userId": "asha", "seats": ["A1", "A2"], "total": 3000, "status": "held", "ticketCode": null }
```

## 2. Five requests for one seat

Whatever the timing, only one of them gets it.

**Step 1. Input**

```http
POST /api/events

{
  "name": "Jazz Night",
  "startsAt": "2099-06-11T18:00:00.000Z",
  "rows": 2,
  "seatsPerRow": 5,
  "pricePerSeat": 1500
}
```

**Expected output**

```http
201
```

`<event>` is the `id` of this response.

**Step 2. Input**, 5 times at the same moment

```http
POST /api/events/<event>/reservations
X-User-Id: asha

{ "seats": ["A1"] }
```

**Expected output**

```http
201, 409, 409, 409, 409   (in any order)
```

**Step 3. Input**

```http
GET /api/events/<event>/seats
```

**Expected output**

```http
200

{ "available": 9, "held": 1, "booked": 0 }
```

## 3. At most six seats for one person

Four seats are held already, so three more are too many.

**Step 1. Input**

```http
POST /api/events

{
  "name": "Jazz Night",
  "startsAt": "2099-06-11T18:00:00.000Z",
  "rows": 2,
  "seatsPerRow": 5,
  "pricePerSeat": 1500
}
```

**Expected output**

```http
201
```

`<event>` is the `id` of this response.

**Step 2. Input**

```http
POST /api/events/<event>/reservations
X-User-Id: asha

{ "seats": ["A1", "A2", "A3", "A4"] }
```

**Expected output**

```http
201
```

**Step 3. Input**

```http
POST /api/events/<event>/reservations
X-User-Id: asha

{ "seats": ["B1", "B2", "B3"] }
```

**Expected output**

```http
409

{ "error": { "code": "SEAT_LIMIT_REACHED" } }
```

## 4. Confirming a hold

The ticket is issued and the seat becomes booked.

**Step 1. Input**

```http
POST /api/events

{
  "name": "Jazz Night",
  "startsAt": "2099-06-11T18:00:00.000Z",
  "rows": 2,
  "seatsPerRow": 5,
  "pricePerSeat": 1500
}
```

**Expected output**

```http
201
```

`<event>` is the `id` of this response.

**Step 2. Input**

```http
POST /api/events/<event>/reservations
X-User-Id: asha

{ "seats": ["A1"] }
```

**Expected output**

```http
201
```

`<reservation>` is the `id` of this response.

**Step 3. Input**

```http
POST /api/reservations/<reservation>/confirm
X-User-Id: asha
```

**Expected output**

```http
200

{ "status": "confirmed", "ticketCode": "TICKET-000001" }
```

**Step 4. Input**

```http
GET /api/events/<event>/seats
```

**Expected output**

```http
200

{ "available": 9, "held": 0, "booked": 1 }
```

## 5. Cancelling a booking too late

The event starts in one hour. Bookings are final during the last 24 hours.

**Step 1. Input**

```http
POST /api/events

{ "name": "Jazz Night", "startsAt": "{{inHours:1 } }", "rows": 2, "seatsPerRow": 5, "pricePerSeat": 1500 }
```

**Expected output**

```http
201
```

`<event>` is the `id` of this response.

**Step 2. Input**

```http
POST /api/events/<event>/reservations
X-User-Id: asha

{ "seats": ["A1"] }
```

**Expected output**

```http
201
```

`<reservation>` is the `id` of this response.

**Step 3. Input**

```http
POST /api/reservations/<reservation>/confirm
X-User-Id: asha
```

**Expected output**

```http
200
```

**Step 4. Input**

```http
POST /api/reservations/<reservation>/cancel
X-User-Id: asha
```

**Expected output**

```http
409

{ "error": { "code": "CANCELLATION_CLOSED" } }
```
