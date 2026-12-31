'use strict';

/** Stands in for the external ticketing system. */
module.exports = function createTicketIssuer({ delay = 30 } = {}) {
  let sequence = 0;
  return {
    async issue() {
      await new Promise((resolve) => { setTimeout(resolve, delay); });
      sequence += 1;
      return `TICKET-${String(sequence).padStart(6, '0')}`;
    },
  };
};
