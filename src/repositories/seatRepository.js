'use strict';

const AsyncTable = require('./asyncTable');

/** Seats of an event: { label, reservationId }. A free seat has no reservation. */
class SeatRepository {
  constructor() {
    this.table = new AsyncTable();
  }

  async createForEvent(eventId, labels) {
    await this.table.set(eventId, labels.map((label) => ({ label, reservationId: null })));
  }

  async findByEvent(eventId) {
    return (await this.table.get(eventId)) || [];
  }

  async assign(eventId, labels, reservationId) {
    const seats = await this.findByEvent(eventId);
    const updated = seats.map((seat) => (labels.includes(seat.label) ? { ...seat, reservationId } : seat));
    await this.table.set(eventId, updated);
  }

  /** Frees the seats that belong to a reservation. */
  async release(eventId, reservationId) {
    const seats = await this.findByEvent(eventId);
    const updated = seats.map((seat) => (seat.reservationId === reservationId ? { ...seat, reservationId: null } : seat));
    await this.table.set(eventId, updated);
  }
}

module.exports = SeatRepository;
