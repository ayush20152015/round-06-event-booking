'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

/** One event with two rows of five seats that starts in ten days. */
async function setup() {
  const clock = { time: Date.parse('2025-06-01T10:00:00.000Z'), now() { return this.time; } };
  const ticketIssuer = { issue: jest.fn(async (reservation) => `T-${reservation.id}`) };
  const api = request(createApp({ clock, ticketIssuer }));
  const { body: event } = await api.post('/api/events').send({
    name: 'Jazz Night', startsAt: '2025-06-11T10:00:00.000Z', rows: 2, seatsPerRow: 5, pricePerSeat: 1500,
  });
  const as = (user) => ({
    reserve: (...seats) => api.post(`/api/events/${event.id}/reservations`).set('X-User-Id', user).send({ seats }),
    get: (id) => api.get(`/api/reservations/${id}`).set('X-User-Id', user),
    confirm: (id) => api.post(`/api/reservations/${id}/confirm`).set('X-User-Id', user),
    cancel: (id) => api.post(`/api/reservations/${id}/cancel`).set('X-User-Id', user),
  });
  const seatMap = async () => (await api.get(`/api/events/${event.id}/seats`)).body;
  const seatStatus = async (label) => (await seatMap()).seats.find((seat) => seat.label === label).status;
  return { api, clock, event, ticketIssuer, seatMap, seatStatus, asha: as('asha'), ben: as('ben'), as };
}

const statuses = (responses) => responses.map((response) => response.status).sort();

module.exports = { setup, statuses, MINUTE, HOUR };
