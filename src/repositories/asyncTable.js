'use strict';

const LATENCY_MS = 2;

/** A key-value table with the timing of a real database: every call is asynchronous and copies its data. */
class AsyncTable {
  constructor() {
    this.rows = new Map();
  }

  static roundTrip() {
    return new Promise((resolve) => { setTimeout(resolve, LATENCY_MS); });
  }

  async get(key) {
    await AsyncTable.roundTrip();
    return this.rows.has(key) ? structuredClone(this.rows.get(key)) : null;
  }

  async set(key, value) {
    await AsyncTable.roundTrip();
    this.rows.set(key, structuredClone(value));
  }

  async all() {
    await AsyncTable.roundTrip();
    return [...this.rows.values()].map((row) => structuredClone(row));
  }
}

module.exports = AsyncTable;
