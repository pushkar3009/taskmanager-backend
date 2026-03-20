const { verifyAccessToken } = require('../utils/jwt');
const { errorResponse } = require('../utils/response');
const User = require('../models/User');

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer '))
      return errorResponse(res, { statusCode: 401, message: 'No token provided' });

    const token = authHeader.split(' ')[1];
    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.id);
    if (!user || !user.isActive)
      return errorResponse(res, { statusCode: 401, message: 'User not found or deactivated' });

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError')
      return errorResponse(res, { statusCode: 401, message: 'Token expired' });
    return errorResponse(res, { statusCode: 401, message: 'Invalid token' });
  }
};

const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role))
    return errorResponse(res, { statusCode: 403, message: `Access denied. Required: ${roles.join(' or ')}` });
  next();
};

module.exports = { authenticate, authorize };