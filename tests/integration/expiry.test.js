'use strict';

const { setup, MINUTE } = require('../helpers');

describe('expired holds', () => {
  test('a hold is valid until just before ten minutes have passed', async () => {
    const { asha, clock } = await setup();
    const { body } = await asha.reserve('A1');
    clock.time += 10 * MINUTE - 1;
    expect((await asha.get(body.id)).body.status).toBe('held');
    clock.time += 1;
    expect((await asha.get(body.id)).body.status).toBe('expired');
  });

  test('the seats become available again', async () => {
    const { asha, ben, clock, seatStatus } = await setup();
    await asha.reserve('A1');
    clock.time += 11 * MINUTE;
    expect(await seatStatus('A1')).toBe('available');
    expect((await ben.reserve('A1')).status).toBe(201);
  });

  test('an expired hold cannot be confirmed', async () => {
    const { asha, clock } = await setup();
    const { body } = await asha.reserve('A1');
    clock.time += 11 * MINUTE;
    const response = await asha.confirm(body.id);
    expect(response.status).toBe(410);
    expect(response.body.error.code).toBe('RESERVATION_EXPIRED');
  });

  test("cancelling an old reservation does not free somebody else's seat", async () => {
    const { asha, ben, clock, seatStatus } = await setup();
    const { body: old } = await asha.reserve('A1');
    clock.time += 11 * MINUTE;
    await ben.reserve('A1');
    expect((await asha.cancel(old.id)).status).toBe(410);
    expect(await seatStatus('A1')).toBe('held');
  });
});
