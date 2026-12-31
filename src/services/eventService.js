'use strict';

const { notFound } = require('../utils/errors');
const { buildSeatLabels } = require('../utils/seatLabels');
const { validateEvent } = require('../utils/validators');

class EventService {
  constructor({ events, seats, reservationService, clock }) {
    this.events = events;
    this.seats = seats;
    this.reservationService = reservationService;
    this.clock = clock;
  }

  async create(input) {
    const event = await this.events.insert(validateEvent(input, this.clock.now()));
    await this.seats.createForEvent(event.id, buildSeatLabels(event.rows, event.seatsPerRow));
    return event;
  }

  list() {
    return this.events.findAll();
  }

  async get(id) {
    const event = await this.events.findById(id);
    if (!event) throw notFound(`Event ${id} does not exist`);
    return event;
  }

  async seatMap(id) {
    await this.get(id);
    const seats = await this.reservationService.seatStatuses(id);
    const count = (status) => seats.filter((seat) => seat.status === status).length;
    const booked = count('booked');
    return { eventId: id, available: seats.length - booked, held: count('held'), booked, seats };
  }
}

module.exports = EventService;
