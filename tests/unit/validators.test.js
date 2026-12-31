'use strict';

const { validateEvent, validateSeatSelection } = require('../../src/utils/validators');
const { buildSeatLabels } = require('../../src/utils/seatLabels');

describe('buildSeatLabels', () => {
  test('letters are rows and numbers are seats', () => {
    expect(buildSeatLabels(2, 2)).toEqual(['A1', 'A2', 'B1', 'B2']);
  });
});

describe('validateEvent', () => {
  const event = { name: 'Jazz', startsAt: '2025-06-11T10:00:00.000Z', rows: 1, seatsPerRow: 1, pricePerSeat: 0 };

  test('an event in the past is rejected', () => {
    expect(() => validateEvent(event, Date.parse('2025-07-01T00:00:00.000Z'))).toThrow(/future/);
  });

  test('a theatre has at most 26 rows', () => {
    expect(() => validateEvent({ ...event, rows: 27 }, 0)).toThrow(/rows/);
  });
});

describe('validateSeatSelection', () => {
  test('at least one seat is needed', () => {
    expect(() => validateSeatSelection([])).toThrow(/at least one/);
  });

  test('a seat can only be chosen once', () => {
    expect(() => validateSeatSelection(['A1', 'A1'])).toThrow(/twice/);
  });
});
