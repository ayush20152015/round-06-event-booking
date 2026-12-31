'use strict';

const AsyncTable = require('./asyncTable');

class EventRepository {
  constructor() {
    this.table = new AsyncTable();
    this.sequence = 0;
  }

  async insert(fields) {
    this.sequence += 1;
    const event = { id: `event_${this.sequence}`, ...fields };
    await this.table.set(event.id, event);
    return event;
  }

  findById(id) {
    return this.table.get(id);
  }

  findAll() {
    return this.table.all();
  }
}

module.exports = EventRepository;
