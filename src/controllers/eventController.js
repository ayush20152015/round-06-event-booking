'use strict';

const asyncHandler = require('../utils/asyncHandler');

module.exports = (eventService) => ({
  create: asyncHandler(async (req, res) => {
    res.status(201).json(await eventService.create(req.body));
  }),

  list: asyncHandler(async (req, res) => {
    res.json({ data: await eventService.list() });
  }),

  get: asyncHandler(async (req, res) => {
    res.json(await eventService.get(req.params.id));
  }),

  seats: asyncHandler(async (req, res) => {
    res.json(await eventService.seatMap(req.params.id));
  }),
});
