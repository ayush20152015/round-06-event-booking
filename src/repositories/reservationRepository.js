'use strict';

const AsyncTable = require('./asyncTable');

class ReservationRepository {
  constructor() {
    this.table = new AsyncTable();
    this.sequence = 0;
  }

  async insert(fields) {
    this.sequence += 1;
    const reservation = { id: `res_${this.sequence}`, ...fields };
    await this.table.set(reservation.id, reservation);
    return reservation;
  }

  async save(reservation) {
    await this.table.set(reservation.id, reservation);
    return reservation;
  }

  findById(id) {
    return this.table.get(id);
  }

  async findByEvent(eventId) {
    return (await this.table.all()).filter((reservation) => reservation.eventId === eventId);
  }
}

module.exports = ReservationRepository;
