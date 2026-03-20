const User = require('../models/User');
const { generateTokenPair, verifyRefreshToken } = require('../utils/jwt');
const { successResponse, errorResponse } = require('../utils/response');
const logger = require('../utils/logger');

const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (await User.findOne({ email }))
      return errorResponse(res, { statusCode: 409, message: 'Email already registered' });
    const user = await User.create({ name, email, password });
    const tokens = generateTokenPair(user);
    user.refreshToken = tokens.refreshToken;
    user.lastLogin = new Date();
    await user.save();
    logger.info(`Registered: ${email}`);
    return successResponse(res, { statusCode: 201, message: 'Account created', data: { user, ...tokens } });
  } catch (err) { next(err); }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password)))
      return errorResponse(res, { statusCode: 401, message: 'Invalid email or password' });
    if (!user.isActive)
      return errorResponse(res, { statusCode: 403, message: 'Account deactivated' });
    const tokens = generateTokenPair(user);
    user.refreshToken = tokens.refreshToken;
    user.lastLogin = new Date();
    await user.save();
    user.password = undefined;
    logger.info(`Login: ${email}`);
    return successResponse(res, { message: 'Login successful', data: { user, ...tokens } });
  } catch (err) { next(err); }
};

const refreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return errorResponse(res, { statusCode: 400, message: 'Refresh token required' });
    const decoded = verifyRefreshToken(refreshToken);
    const user = await User.findById(decoded.id).select('+refreshToken');
    if (!user || user.refreshToken !== refreshToken)
      return errorResponse(res, { statusCode: 401, message: 'Invalid refresh token' });
    const tokens = generateTokenPair(user);
    user.refreshToken = tokens.refreshToken;
    await user.save();
    return successResponse(res, { message: 'Token refreshed', data: tokens });
  } catch (err) {
    if (err.name === 'TokenExpiredError' || err.name === 'JsonWebTokenError')
      return errorResponse(res, { statusCode: 401, message: 'Refresh token invalid or expired' });
    next(err);
  }
};

const logout = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user._id, { refreshToken: null });
    return successResponse(res, { message: 'Logged out successfully' });
  } catch (err) { next(err); }
};

const getMe = (req, res) => successResponse(res, { data: req.user });

module.exports = { register, login, refreshToken, logout, getMe };