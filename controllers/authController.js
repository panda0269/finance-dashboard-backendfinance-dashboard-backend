const Joi = require('joi');
const authService = require('../services/authService');
const { sendSuccess } = require('../utils/responseHandler');
const AppError = require('../utils/AppError');

// ─── Validation Schemas ────────────────────────────────────────────────────

const registerSchema = Joi.object({
    name: Joi.string().min(2).max(50).required().messages({
        'string.min': 'Name must be at least 2 characters',
        'string.max': 'Name cannot exceed 50 characters',
        'any.required': 'Name is required',
    }),
    email: Joi.string().email().required().messages({
        'string.email': 'Please provide a valid email address',
        'any.required': 'Email is required',
    }),
    password: Joi.string().min(6).required().messages({
        'string.min': 'Password must be at least 6 characters',
        'any.required': 'Password is required',
    }),
    role: Joi.string().valid('Admin', 'Analyst', 'Viewer').default('Viewer'),
});

const loginSchema = Joi.object({
    email: Joi.string().email().required().messages({
        'string.email': 'Please provide a valid email address',
        'any.required': 'Email is required',
    }),
    password: Joi.string().required().messages({
        'any.required': 'Password is required',
    }),
});

const updateStatusSchema = Joi.object({
    status: Joi.string().valid('active', 'inactive').required().messages({
        'any.only': 'Status must be active or inactive',
        'any.required': 'Status is required',
    }),
});

const updateRoleSchema = Joi.object({
    role: Joi.string().valid('Admin', 'Analyst', 'Viewer').required().messages({
        'any.only': 'Role must be Admin, Analyst, or Viewer',
        'any.required': 'Role is required',
    }),
});

// ─── Controllers ──────────────────────────────────────────────────────────

/**
 * POST /api/auth/register
 * Public route — anyone can register
 */
const register = async (req, res, next) => {
    try {
        const { error, value } = registerSchema.validate(req.body, { abortEarly: false });
        if (error) {
            const messages = error.details.map((d) => d.message);
            return next(new AppError(messages.join(', '), 400));
        }

        const result = await authService.registerUser(value);
        sendSuccess(res, 201, 'Account created successfully', result);
    } catch (err) {
        next(err);
    }
};

/**
 * POST /api/auth/login
 * Public route — returns JWT token
 */
const login = async (req, res, next) => {
    try {
        const { error, value } = loginSchema.validate(req.body, { abortEarly: false });
        if (error) {
            const messages = error.details.map((d) => d.message);
            return next(new AppError(messages.join(', '), 400));
        }

        const result = await authService.loginUser(value);
        sendSuccess(res, 200, 'Login successful', result);
    } catch (err) {
        next(err);
    }
};

/**
 * GET /api/auth/me
 * Protected — returns the currently logged-in user's data
 */
const getMe = async (req, res, next) => {
    try {
        sendSuccess(res, 200, 'User profile retrieved', req.user.toSafeObject());
    } catch (err) {
        next(err);
    }
};

/**
 * GET /api/auth/users
 * Admin only — lists all users
 */
const getAllUsers = async (req, res, next) => {
    try {
        const users = await authService.getAllUsers();
        sendSuccess(res, 200, 'Users retrieved successfully', { count: users.length, users });
    } catch (err) {
        next(err);
    }
};

/**
 * PATCH /api/auth/users/:id/status
 * Admin only — activate or deactivate a user
 */
const updateUserStatus = async (req, res, next) => {
    try {
        const { error, value } = updateStatusSchema.validate(req.body);
        if (error) {
            return next(new AppError(error.details[0].message, 400));
        }

        const user = await authService.updateUserStatus(req.params.id, value.status);
        sendSuccess(res, 200, `User status updated to ${value.status}`, user);
    } catch (err) {
        next(err);
    }
};

/**
 * PATCH /api/auth/users/:id/role
 * Admin only — change a user's role
 */
const updateUserRole = async (req, res, next) => {
    try {
        const { error, value } = updateRoleSchema.validate(req.body);
        if (error) {
            return next(new AppError(error.details[0].message, 400));
        }

        const user = await authService.updateUserRole(req.params.id, value.role);
        sendSuccess(res, 200, `User role updated to ${value.role}`, user);
    } catch (err) {
        next(err);
    }
};

module.exports = { register, login, getMe, getAllUsers, updateUserStatus, updateUserRole };