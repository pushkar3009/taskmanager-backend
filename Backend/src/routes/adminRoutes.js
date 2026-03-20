const express = require('express');
const router = express.Router();
const { getAllUsers, updateUserRole, toggleUserStatus, getDashboard } = require('../controllers/adminController');
const { authenticate, authorize } = require('../middleware/auth');
const { mongoIdValidator, validate } = require('../middleware/validate');

router.use(authenticate, authorize('admin'));
router.get('/dashboard', getDashboard);
router.get('/users', getAllUsers);
router.patch('/users/:id/role', mongoIdValidator, validate, updateUserRole);
router.patch('/users/:id/status', mongoIdValidator, validate, toggleUserStatus);

module.exports = router;