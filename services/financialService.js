const FinancialRecord = require('../models/FinancialRecord');
const AppError = require('../utils/AppError');

/**
 * BUILD FILTER OBJECT
 * Converts query params into a MongoDB filter object.
 * Called by getRecords to support flexible filtering.
 */
const buildFilter = ({ type, category, startDate, endDate }) => {
    const filter = {};

    if (type) {
        filter.type = type; // 'income' or 'expense'
    }

    if (category) {
        filter.category = category;
    }

    // Date range filter — builds a $gte/$lte range if one or both dates provided
    if (startDate || endDate) {
        filter.date = {};
        if (startDate) filter.date.$gte = new Date(startDate);
        if (endDate) {
            // Set to end of day so the endDate is inclusive
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            filter.date.$lte = end;
        }
    }

    return filter;
};

/**
 * CREATE RECORD
 * Admin and Analyst only (enforced at route level).
 * createdBy is always taken from the logged-in user — never from request body.
 */
const createRecord = async (data, userId) => {
    const record = await FinancialRecord.create({
        ...data,
        createdBy: userId, // Ensures a user can't fake who created the record
    });

    // Populate creator info for the response
    await record.populate('createdBy', 'name email role');
    return record;
};

/**
 * GET ALL RECORDS (with filtering and pagination)
 * All roles can access this — role restriction is at the route level.
 */
const getRecords = async (queryParams) => {
    const {
        type,
        category,
        startDate,
        endDate,
        page = 1,
        limit = 10,
        sortBy = 'date',
        order = 'desc',
    } = queryParams;

    const filter = buildFilter({ type, category, startDate, endDate });

    // Calculate how many documents to skip for pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sortOrder = order === 'asc' ? 1 : -1;

    // Run count and data queries in parallel for performance
    const [records, total] = await Promise.all([
        FinancialRecord.find(filter)
            .populate('createdBy', 'name email')
            .sort({ [sortBy]: sortOrder })
            .skip(skip)
            .limit(parseInt(limit)),
        FinancialRecord.countDocuments(filter),
    ]);

    return {
        records,
        pagination: {
            total,
            page: parseInt(page),
            limit: parseInt(limit),
            totalPages: Math.ceil(total / parseInt(limit)),
            hasNextPage: parseInt(page) < Math.ceil(total / parseInt(limit)),
            hasPrevPage: parseInt(page) > 1,
        },
    };
};

/**
 * GET SINGLE RECORD BY ID
 */
const getRecordById = async (id) => {
    const record = await FinancialRecord.findById(id).populate('createdBy', 'name email role');

    if (!record) {
        throw new AppError('No financial record found with that ID.', 404);
    }

    return record;
};

/**
 * UPDATE RECORD
 * Admin only (enforced at route level).
 * runValidators ensures schema rules apply to updates too.
 */
const updateRecord = async (id, data) => {
    // Prevent createdBy from being changed via update
    delete data.createdBy;

    const record = await FinancialRecord.findByIdAndUpdate(id, data, {
        new: true,
        runValidators: true,
    }).populate('createdBy', 'name email');

    if (!record) {
        throw new AppError('No financial record found with that ID.', 404);
    }

    return record;
};

/**
 * SOFT DELETE RECORD
 * Admin only (enforced at route level).
 * Sets isDeleted = true instead of actually removing the document.
 * The pre-find middleware in the model ensures deleted records are never returned.
 */
const deleteRecord = async (id) => {
    // Use findByIdAndUpdate to bypass the pre-find middleware that excludes deleted records
    const record = await FinancialRecord.findByIdAndUpdate(
        id,
        { isDeleted: true },
        { new: true }
    );

    if (!record) {
        throw new AppError('No financial record found with that ID.', 404);
    }

    return record;
};

module.exports = {
    createRecord,
    getRecords,
    getRecordById,
    updateRecord,
    deleteRecord,
};