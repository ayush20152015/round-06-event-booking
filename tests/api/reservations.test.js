'use strict';

const { setup, HOUR } = require('../helpers');

describe('reserving', () => {
  test('holds the seats for ten minutes', async () => {
    const { asha, event } = await setup();
    const response = await asha.reserve('A1', 'A2');
    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      eventId: event.id, userId: 'asha', seats: ['A1', 'A2'], total: 3000, status: 'held', expiresAt: '2025-06-01T10:10:00.000Z',
    });
  });

  test('a held seat is not available to others', async () => {
    const { asha, ben, seatMap } = await setup();
    await asha.reserve('A1');
    const response = await ben.reserve('A1');
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('SEATS_UNAVAILABLE');
    expect(await seatMap()).toMatchObject({ available: 9, held: 1, booked: 0 });
  });

  test('a seat that does not exist is a validation error', async () => {
    expect((await (await setup()).asha.reserve('Z9')).status).toBe(400);
  });

  test('one person gets at most six seats per event', async () => {
    const { asha } = await setup();
    await asha.reserve('A1', 'A2', 'A3', 'A4');
    const response = await asha.reserve('B1', 'B2', 'B3');
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('SEAT_LIMIT_REACHED');
  });

  test('a user id is required', async () => {
    const { api, event } = await setup();
    expect((await api.post(`/api/events/${event.id}/reservations`).send({ seats: ['A1'] })).status).toBe(401);
  });

  test("somebody else's reservation cannot be opened", async () => {
    const { asha, ben } = await setup();
    const { body } = await asha.reserve('A1');
    expect((await ben.get(body.id)).status).toBe(403);
  });
});

describe('confirming and cancelling', () => {
  test('a confirmed reservation has a ticket and its seats are booked', async () => {
    const { asha, seatStatus } = await setup();
    const { body } = await asha.reserve('A1');
    const response = await asha.confirm(body.id);
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ status: 'confirmed', ticketCode: `T-${body.id}` });
    expect(await seatStatus('A1')).toBe('booked');
  });

  test('a hold survives a failure of the ticketing system', async () => {
    const { asha, ticketIssuer } = await setup();
    const { body } = await asha.reserve('A1');
    ticketIssuer.issue.mockRejectedValueOnce(new Error('timeout'));
    expect((await asha.confirm(body.id)).status).toBe(502);
    expect((await asha.get(body.id)).body).toMatchObject({ status: 'held', ticketCode: null });
  });

  test('cancelling a hold frees its seats', async () => {
    const { asha, ben } = await setup();
    const { body } = await asha.reserve('A1');
    expect((await asha.cancel(body.id)).body.status).toBe('cancelled');
    expect((await ben.reserve('A1')).status).toBe(201);
  });

  test('a booking cannot be cancelled in the last 24 hours', async () => {
    const { asha, clock, event } = await setup();
    const { body } = await asha.reserve('A1');
    await asha.confirm(body.id);
    clock.time = Date.parse(event.startsAt) - 23 * HOUR;
    const response = await asha.cancel(body.id);
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('CANCELLATION_CLOSED');
  });
});

describe('events', () => {
  test('creating an event creates its seats', async () => {
    const { seatMap } = await setup();
    expect(await seatMap()).toMatchObject({ available: 10, held: 0, booked: 0 });
  });

  test('an unknown event answers 404', async () => {
    expect((await (await setup()).api.get('/api/events/event_404/seats')).status).toBe(404);
  });
});
