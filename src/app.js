'use strict';

const express = require('express');
const defaults = require('./config');
const EventRepository = require('./repositories/eventRepository');
const SeatRepository = require('./repositories/seatRepository');
const ReservationRepository = require('./repositories/reservationRepository');
const EventService = require('./services/eventService');
const ReservationService = require('./services/reservationService');
const createTicketIssuer = require('./services/ticketIssuer');
const createRoutes = require('./routes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

/**
 * clock: { now() } in milliseconds.
 * ticketIssuer: { issue(reservation) } resolves to a ticket code, or rejects when it is unavailable.
 */
function createApp({ clock = Date, ticketIssuer = createTicketIssuer(), config: overrides = {} } = {}) {
  const config = { ...defaults, ...overrides };
  const events = new EventRepository();
  const seats = new SeatRepository();
  const reservations = new ReservationRepository();
  const reservationService = new ReservationService({ events, seats, reservations, ticketIssuer, clock, config });
  const eventService = new EventService({ events, seats, reservationService, clock });

  const app = express();
  app.use(express.json());
  app.get('/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/api', createRoutes({ eventService, reservationService }));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
