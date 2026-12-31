'use strict';

const asyncHandler = require('../utils/asyncHandler');

module.exports = (reservationService) => ({
  create: asyncHandler(async (req, res) => {
    res.status(201).json(await reservationService.reserve(req.params.id, req.userId, req.body.seats));
  }),

  get: asyncHandler(async (req, res) => {
    res.json(await reservationService.get(req.params.id, req.userId));
  }),

  confirm: asyncHandler(async (req, res) => {
    res.json(await reservationService.confirm(req.params.id, req.userId));
  }),

  cancel: asyncHandler(async (req, res) => {
    res.json(await reservationService.cancel(req.params.id, req.userId));
  }),
});
