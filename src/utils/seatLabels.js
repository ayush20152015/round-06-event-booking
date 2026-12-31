'use strict';

/** Two rows of three seats give A1, A2, A3, B1, B2, B3. */
function buildSeatLabels(rows, seatsPerRow) {
  const labels = [];
  for (let row = 0; row < rows; row += 1) {
    for (let seat = 1; seat <= seatsPerRow; seat += 1) labels.push(`${String.fromCharCode(65 + row)}${seat}`);
  }
  return labels;
}

module.exports = { buildSeatLabels };
