'use strict';

require('dotenv').config({ quiet: true });

module.exports = {
  port: Number(process.env.PORT) || 3006,
  holdMinutes: 10,
  maxSeatsPerUser: 6,
  cancellationHours: 24,
};
