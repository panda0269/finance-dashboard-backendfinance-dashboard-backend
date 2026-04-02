const express = require('express');
const router = express.Router();
const {
    register,
    login,
    getMe,
    getAllUsers,
    updateUserStatus,
    updateUserRole,
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { checkRole } = require('../middleware/checkRole');

// Public routes — no token needed
router.post('/register', register);
router.post('/login', login);

// Protected routes — token required
router.get('/me', protect, getMe);

// Admin-only routes — token + Admin role required
// protect runs first, THEN checkRole checks the role
router.get('/users', protect, checkRole('Admin'), getAllUsers);
router.patch('/users/:id/status', protect, checkRole('Admin'), updateUserStatus);
router.patch('/users/:id/role', protect, checkRole('Admin'), updateUserRole);

module.exports = router;