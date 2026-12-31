'use strict';

const { AppError, conflict, forbidden, notFound } = require('../utils/errors');
const { validateSeatSelection } = require('../utils/validators');

const MINUTE = 60 * 1000;

class ReservationService {
  constructor({ events, seats, reservations, ticketIssuer, clock, config }) {
    this.events = events;
    this.seats = seats;
    this.reservations = reservations;
    this.ticketIssuer = ticketIssuer;
    this.clock = clock;
    this.config = config;
  }

  /** Holds run out by themselves, so the stored status is only half of the story. */
  currentStatus(reservation) {
    const hasRunOut = reservation.status === 'held' && this.clock.now() > Date.parse(reservation.expiresAt);
    return hasRunOut ? 'expired' : reservation.status;
  }

  async activeReservations(eventId) {
    const reservations = await this.reservations.findByEvent(eventId);
    return reservations.filter((reservation) => ['held', 'confirmed'].includes(reservation.status));
  }

  async seatStatuses(eventId) {
    const seats = await this.seats.findByEvent(eventId);
    const active = new Map((await this.activeReservations(eventId)).map((item) => [item.id, item.status]));
    return seats.map(({ label, reservationId }) => {
      const reserved = active.get(reservationId);
      if (!reserved) return { label, status: 'available' };
      return { label, status: reserved === 'confirmed' ? 'booked' : 'held' };
    });
  }

  async find(id, userId) {
    const reservation = await this.reservations.findById(id);
    if (!reservation) throw notFound(`Reservation ${id} does not exist`);
    if (reservation.userId !== userId) throw forbidden('This reservation belongs to somebody else');
    return reservation;
  }

  view(reservation) {
    return { ...reservation, status: this.currentStatus(reservation) };
  }

  async get(id, userId) {
    return this.view(await this.find(id, userId));
  }

  async reserve(eventId, userId, selection) {
    const labels = validateSeatSelection(selection);
    const event = await this.events.findById(eventId);
    if (!event) throw notFound(`Event ${eventId} does not exist`);
    if (this.clock.now() >= Date.parse(event.startsAt)) throw conflict('The event has already started', 'EVENT_STARTED');

    const statuses = new Map((await this.seatStatuses(eventId)).map((seat) => [seat.label, seat.status]));
    const taken = labels.filter((label) => statuses.has(label) && statuses.get(label) !== 'available');
    if (taken.length > 0) throw conflict(`Seats already taken: ${taken.join(', ')}`, 'SEATS_UNAVAILABLE');

    if (labels.length > this.config.maxSeatsPerUser) {
      throw conflict(`At most ${this.config.maxSeatsPerUser} seats per person`, 'SEAT_LIMIT_REACHED');
    }

    const now = this.clock.now();
    const reservation = await this.reservations.insert({
      eventId,
      userId,
      seats: labels,
      total: labels.length * event.pricePerSeat,
      status: 'held',
      ticketCode: null,
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + this.config.holdMinutes * MINUTE).toISOString(),
    });
    await this.seats.assign(eventId, labels, reservation.id);
    return reservation;
  }

  async confirm(id, userId) {
    const reservation = await this.find(id, userId);
    const { status } = reservation;
    if (status !== 'held') throw conflict(`A ${status} reservation cannot be confirmed`, 'INVALID_STATE');
    let ticketCode;
    try {
      await this.reservations.save({ ...reservation, status: 'confirmed' });
      ticketCode = await this.ticketIssuer.issue(reservation);
    } catch {
      throw new AppError(502, 'TICKETING_UNAVAILABLE', 'The ticket could not be issued. Try again.');
    }
    return this.reservations.save({ ...reservation, status: 'confirmed', ticketCode });
  }

  async cancel(id, userId) {
    const reservation = await this.find(id, userId);
    if (reservation.status === 'confirmed') {
      const event = await this.events.findById(reservation.eventId);
      const timeLeft = Date.parse(event.startsAt) - this.clock.now();
      if (timeLeft < this.config.cancellationHours * MINUTE) {
        throw conflict('This booking can no longer be cancelled', 'CANCELLATION_CLOSED');
      }
    }
    const cancelled = await this.reservations.save({ ...reservation, status: 'cancelled' });
    await this.seats.assign(reservation.eventId, reservation.seats, null);
    return cancelled;
  }
}

module.exports = ReservationService;
