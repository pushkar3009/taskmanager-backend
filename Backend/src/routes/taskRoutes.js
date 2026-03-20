const express = require('express');
const router = express.Router();
const { getTasks, getTask, createTask, updateTask, deleteTask, getStats } = require('../controllers/taskController');
const { authenticate } = require('../middleware/auth');
const { createTaskValidator, updateTaskValidator, mongoIdValidator, taskQueryValidator, validate } = require('../middleware/validate');

router.use(authenticate);
router.get('/stats', getStats);
router.get('/', taskQueryValidator, validate, getTasks);
router.post('/', createTaskValidator, validate, createTask);
router.get('/:id', mongoIdValidator, validate, getTask);
router.put('/:id', updateTaskValidator, validate, updateTask);
router.delete('/:id', mongoIdValidator, validate, deleteTask);

module.exports = router;