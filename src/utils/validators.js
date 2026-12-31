'use strict';

const { badRequest } = require('./errors');

const isWholeNumber = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;

function validateEvent({ name, startsAt, rows, seatsPerRow, pricePerSeat } = {}, now) {
  if (typeof name !== 'string' || name.trim() === '') throw badRequest('name is required');
  const start = typeof startsAt === 'string' ? Date.parse(startsAt) : NaN;
  if (Number.isNaN(start) || start <= now) throw badRequest('startsAt must be a date and time in the future');
  if (!isWholeNumber(rows, 1, 26)) throw badRequest('rows must be a whole number from 1 to 26');
  if (!isWholeNumber(seatsPerRow, 1, 50)) throw badRequest('seatsPerRow must be a whole number from 1 to 50');
  if (!isWholeNumber(pricePerSeat, 0, 10000000)) throw badRequest('pricePerSeat must be a whole number of at least 0');
  return { name: name.trim(), startsAt: new Date(start).toISOString(), rows, seatsPerRow, pricePerSeat };
}

function validateSeatSelection(seats) {
  if (!Array.isArray(seats) || seats.length === 0 || !seats.every((seat) => typeof seat === 'string')) {
    throw badRequest('seats must be a list with at least one seat label');
  }
  return seats;
}

module.exports = { validateEvent, validateSeatSelection };
