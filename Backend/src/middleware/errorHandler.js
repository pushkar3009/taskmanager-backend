const logger = require('../utils/logger');

const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  if (err.name === 'ValidationError') {
    statusCode = 422; message = 'Validation Error';
    const errors = Object.values(err.errors).map(e => ({ field: e.path, message: e.message }));
    return res.status(statusCode).json({ success: false, message, errors });
  }
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue)[0];
    message = `${field} already exists`;
  }
  if (err.name === 'CastError') { statusCode = 400; message = `Invalid ${err.path}`; }
  if (statusCode >= 500) logger.error(`${req.method} ${req.path} - ${err.stack}`);

  res.status(statusCode).json({ success: false, message });
};

module.exports = errorHandler;