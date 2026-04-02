const Joi = require('joi');
const financialService = require('../services/financialService');
const { sendSuccess } = require('../utils/responseHandler');
const AppError = require('../utils/AppError');

// ─── Validation Schemas ────────────────────────────────────────────────────

const VALID_CATEGORIES = [
    'Salary', 'Freelance', 'Investment', 'Food', 'Transport',
    'Healthcare', 'Entertainment', 'Utilities', 'Rent', 'Education',
    'Shopping', 'Other',
];

const createRecordSchema = Joi.object({
    amount: Joi.number().positive().required().messages({
        'number.positive': 'Amount must be a positive number',
        'any.required': 'Amount is required',
    }),
    type: Joi.string().valid('income', 'expense').required().messages({
        'any.only': 'Type must be income or expense',
        'any.required': 'Type is required',
    }),
    category: Joi.string().valid(...VALID_CATEGORIES).required().messages({
        'any.only': `Category must be one of: ${VALID_CATEGORIES.join(', ')}`,
        'any.required': 'Category is required',
    }),
    date: Joi.date().iso().default(Date.now).messages({
        'date.format': 'Date must be in ISO format (YYYY-MM-DD)',
    }),
    notes: Joi.string().max(500).optional().allow('').messages({
        'string.max': 'Notes cannot exceed 500 characters',
    }),
});

const updateRecordSchema = Joi.object({
    amount: Joi.number().positive().optional(),
    type: Joi.string().valid('income', 'expense').optional(),
    category: Joi.string().valid(...VALID_CATEGORIES).optional(),
    date: Joi.date().iso().optional(),
    notes: Joi.string().max(500).optional().allow(''),
}).min(1).messages({ // At least one field required for an update
    'object.min': 'Please provide at least one field to update',
});

const filterQuerySchema = Joi.object({
    type: Joi.string().valid('income', 'expense').optional(),
    category: Joi.string().valid(...VALID_CATEGORIES).optional(),
    startDate: Joi.date().iso().optional(),
    endDate: Joi.date().iso().optional(),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10),
    sortBy: Joi.string().valid('date', 'amount', 'createdAt').default('date'),
    order: Joi.string().valid('asc', 'desc').default('desc'),
});

// ─── Controllers ──────────────────────────────────────────────────────────

/**
 * POST /api/financial
 * Admin and Analyst only
 */
const createRecord = async (req, res, next) => {
    try {
        const { error, value } = createRecordSchema.validate(req.body, { abortEarly: false });
        if (error) {
            const messages = error.details.map((d) => d.message);
            return next(new AppError(messages.join(', '), 400));
        }

        const record = await financialService.createRecord(value, req.user._id);
        sendSuccess(res, 201, 'Financial record created successfully', record);
    } catch (err) {
        next(err);
    }
};

/**
 * GET /api/financial
 * All roles — supports filtering, sorting, pagination via query params
 */
const getRecords = async (req, res, next) => {
    try {
        const { error, value } = filterQuerySchema.validate(req.query, { abortEarly: false });
        if (error) {
            const messages = error.details.map((d) => d.message);
            return next(new AppError(messages.join(', '), 400));
        }

        const result = await financialService.getRecords(value);
        sendSuccess(res, 200, 'Records retrieved successfully', result);
    } catch (err) {
        next(err);
    }
};

/**
 * GET /api/financial/:id
 * All roles
 */
const getRecordById = async (req, res, next) => {
    try {
        const record = await financialService.getRecordById(req.params.id);
        sendSuccess(res, 200, 'Record retrieved successfully', record);
    } catch (err) {
        next(err);
    }
};

/**
 * PUT /api/financial/:id
 * Admin only
 */
const updateRecord = async (req, res, next) => {
    try {
        const { error, value } = updateRecordSchema.validate(req.body, { abortEarly: false });
        if (error) {
            const messages = error.details.map((d) => d.message);
            return next(new AppError(messages.join(', '), 400));
        }

        const record = await financialService.updateRecord(req.params.id, value);
        sendSuccess(res, 200, 'Record updated successfully', record);
    } catch (err) {
        next(err);
    }
};

/**
 * DELETE /api/financial/:id
 * Admin only — performs a soft delete
 */
const deleteRecord = async (req, res, next) => {
    try {
        await financialService.deleteRecord(req.params.id);
        sendSuccess(res, 200, 'Record deleted successfully');
    } catch (err) {
        next(err);
    }
};

module.exports = { createRecord, getRecords, getRecordById, updateRecord, deleteRecord };