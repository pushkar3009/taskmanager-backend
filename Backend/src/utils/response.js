const successResponse = (res, { statusCode = 200, message = 'Success', data = null, meta = null } = {}) => {
  const r = { success: true, message };
  if (data !== null) r.data = data;
  if (meta !== null) r.meta = meta;
  return res.status(statusCode).json(r);
};

const errorResponse = (res, { statusCode = 500, message = 'Internal Server Error', errors = null } = {}) => {
  const r = { success: false, message };
  if (errors !== null) r.errors = errors;
  return res.status(statusCode).json(r);
};

module.exports = { successResponse, errorResponse };