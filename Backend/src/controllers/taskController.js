const Task = require('../models/Task');
const { successResponse, errorResponse } = require('../utils/response');

const getTasks = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, status, priority, sortBy = 'createdAt', order = 'desc', search } = req.query;
    const filter = {};
    if (req.user.role !== 'admin') filter.owner = req.user._id;
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (search) filter.$or = [{ title: { $regex: search, $options: 'i' } }, { description: { $regex: search, $options: 'i' } }];
    const skip = (page - 1) * limit;
    const [tasks, total] = await Promise.all([
      Task.find(filter).populate('owner', 'name email').sort({ [sortBy]: order === 'asc' ? 1 : -1 }).skip(skip).limit(Number(limit)),
      Task.countDocuments(filter),
    ]);
    return successResponse(res, { data: tasks, meta: { total, page: Number(page), limit: Number(limit), totalPages: Math.ceil(total / limit) } });
  } catch (err) { next(err); }
};

const getTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id).populate('owner', 'name email');
    if (!task) return errorResponse(res, { statusCode: 404, message: 'Task not found' });
    if (req.user.role !== 'admin' && task.owner._id.toString() !== req.user._id.toString())
      return errorResponse(res, { statusCode: 403, message: 'Access denied' });
    return successResponse(res, { data: task });
  } catch (err) { next(err); }
};

const createTask = async (req, res, next) => {
  try {
    const task = await Task.create({ ...req.body, owner: req.user._id });
    await task.populate('owner', 'name email');
    return successResponse(res, { statusCode: 201, message: 'Task created', data: task });
  } catch (err) { next(err); }
};

const updateTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return errorResponse(res, { statusCode: 404, message: 'Task not found' });
    if (req.user.role !== 'admin' && task.owner.toString() !== req.user._id.toString())
      return errorResponse(res, { statusCode: 403, message: 'Access denied' });
    ['title', 'description', 'status', 'priority', 'dueDate', 'tags'].forEach(f => { if (req.body[f] !== undefined) task[f] = req.body[f]; });
    await task.save();
    await task.populate('owner', 'name email');
    return successResponse(res, { message: 'Task updated', data: task });
  } catch (err) { next(err); }
};

const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return errorResponse(res, { statusCode: 404, message: 'Task not found' });
    if (req.user.role !== 'admin' && task.owner.toString() !== req.user._id.toString())
      return errorResponse(res, { statusCode: 403, message: 'Access denied' });
    await task.deleteOne();
    return successResponse(res, { message: 'Task deleted' });
  } catch (err) { next(err); }
};

const getStats = async (req, res, next) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { owner: req.user._id };
    const stats = await Task.aggregate([
      { $match: filter },
      { $group: { _id: null, total: { $sum: 1 }, todo: { $sum: { $cond: [{ $eq: ['$status', 'todo'] }, 1, 0] } }, inProgress: { $sum: { $cond: [{ $eq: ['$status', 'in-progress'] }, 1, 0] } }, done: { $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] } }, highPriority: { $sum: { $cond: [{ $eq: ['$priority', 'high'] }, 1, 0] } } } },
    ]);
    return successResponse(res, { data: stats[0] || { total: 0, todo: 0, inProgress: 0, done: 0, highPriority: 0 } });
  } catch (err) { next(err); }
};

module.exports = { getTasks, getTask, createTask, updateTask, deleteTask, getStats };