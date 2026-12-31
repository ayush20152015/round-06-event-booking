'use strict';

const { setup, statuses } = require('../helpers');

describe('simultaneous requests', () => {
  test('one seat goes to one person', async () => {
    const { as, seatMap } = await setup();
    const responses = await Promise.all(['ann', 'bob', 'cat', 'dan', 'eve'].map((user) => as(user).reserve('A1')));
    expect(statuses(responses)).toEqual([201, 409, 409, 409, 409]);
    expect(await seatMap()).toMatchObject({ available: 9, held: 1 });
  });

  test('overlapping selections do not share a seat', async () => {
    const { asha, ben } = await setup();
    expect(statuses(await Promise.all([asha.reserve('A1', 'A2'), ben.reserve('A2', 'A3')]))).toEqual([201, 409]);
  });

  test('different seats can be reserved at the same time', async () => {
    const { asha, ben, seatMap } = await setup();
    expect(statuses(await Promise.all([asha.reserve('A1'), ben.reserve('B1')]))).toEqual([201, 201]);
    expect((await seatMap()).held).toBe(2);
  });

  test('confirming twice issues one ticket', async () => {
    const { asha, ticketIssuer } = await setup();
    const { body } = await asha.reserve('A1');
    expect(statuses(await Promise.all([asha.confirm(body.id), asha.confirm(body.id)]))).toEqual([200, 409]);
    expect(ticketIssuer.issue).toHaveBeenCalledTimes(1);
  });
});
