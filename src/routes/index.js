'use strict';

const { Router } = require('express');
const createEventController = require('../controllers/eventController');
const createReservationController = require('../controllers/reservationController');
const requireUser = require('../middleware/requireUser');

function createRoutes({ eventService, reservationService }) {
  const router = Router();
  const events = createEventController(eventService);
  const reservations = createReservationController(reservationService);

  router.get('/events', events.list);
  router.post('/events', events.create);
  router.get('/events/:id', events.get);
  router.get('/events/:id/seats', events.seats);
  router.post('/events/:id/reservations', requireUser, reservations.create);

  router.get('/reservations/:id', requireUser, reservations.get);
  router.post('/reservations/:id/confirm', requireUser, reservations.confirm);
  router.post('/reservations/:id/cancel', requireUser, reservations.cancel);
  return router;
}

module.exports = createRoutes;
