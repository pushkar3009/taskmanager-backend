const User = require('../models/User');
const Task = require('../models/Task');
const { successResponse, errorResponse } = require('../utils/response');

const getAllUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const [users, total] = await Promise.all([
      User.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(Number(limit)),
      User.countDocuments(),
    ]);
    return successResponse(res, { data: users, meta: { total, page: Number(page), totalPages: Math.ceil(total / limit) } });
  } catch (err) { next(err); }
};

const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    if (!['user', 'admin'].includes(role))
      return errorResponse(res, { statusCode: 400, message: 'Role must be user or admin' });
    if (req.params.id === req.user._id.toString())
      return errorResponse(res, { statusCode: 400, message: 'Cannot change your own role' });
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true });
    if (!user) return errorResponse(res, { statusCode: 404, message: 'User not found' });
    return successResponse(res, { message: `Role updated to ${role}`, data: user });
  } catch (err) { next(err); }
};

const toggleUserStatus = async (req, res, next) => {
  try {
    if (req.params.id === req.user._id.toString())
      return errorResponse(res, { statusCode: 400, message: 'Cannot deactivate yourself' });
    const user = await User.findById(req.params.id);
    if (!user) return errorResponse(res, { statusCode: 404, message: 'User not found' });
    user.isActive = !user.isActive;
    await user.save();
    return successResponse(res, { message: `User ${user.isActive ? 'activated' : 'deactivated'}`, data: user });
  } catch (err) { next(err); }
};

const getDashboard = async (req, res, next) => {
  try {
    const [userStats, taskStats] = await Promise.all([
      User.aggregate([{ $group: { _id: null, total: { $sum: 1 }, active: { $sum: { $cond: ['$isActive', 1, 0] } }, admins: { $sum: { $cond: [{ $eq: ['$role', 'admin'] }, 1, 0] } } } }]),
      Task.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    ]);
    return successResponse(res, { data: { users: userStats[0] || { total: 0, active: 0, admins: 0 }, tasks: taskStats } });
  } catch (err) { next(err); }
};

module.exports = { getAllUsers, updateUserRole, toggleUserStatus, getDashboard };