'use strict';

const { unauthorized } = require('../utils/errors');

/** The API gateway in front of this service signs users in and passes their id in X-User-Id. */
module.exports = function requireUser(req, res, next) {
  const userId = req.get('X-User-Id');
  if (!userId) return next(unauthorized('X-User-Id is required'));
  req.userId = userId;
  return next();
};
