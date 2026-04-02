const mongoose = require('mongoose');

// Predefined categories — keeps data consistent and makes aggregation reliable
const CATEGORIES = [
    'Salary',
    'Freelance',
    'Investment',
    'Food',
    'Transport',
    'Healthcare',
    'Entertainment',
    'Utilities',
    'Rent',
    'Education',
    'Shopping',
    'Other',
];

const FinancialRecordSchema = new mongoose.Schema(
    {
        amount: {
            type: Number,
            required: [true, 'Amount is required'],
            min: [0.01, 'Amount must be greater than 0'],
        },

        type: {
            type: String,
            required: [true, 'Type is required'],
            enum: {
                values: ['income', 'expense'],
                message: 'Type must be either income or expense',
            },
        },

        category: {
            type: String,
            required: [true, 'Category is required'],
            enum: {
                values: CATEGORIES,
                message: `Category must be one of: ${CATEGORIES.join(', ')}`,
            },
        },

        date: {
            type: Date,
            required: [true, 'Date is required'],
            default: Date.now,
        },

        notes: {
            type: String,
            trim: true,
            maxlength: [500, 'Notes cannot exceed 500 characters'],
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User', // References the User model — enables .populate()
            required: [true, 'Record must be associated with a user'],
        },

        isDeleted: {
            type: Boolean,
            default: false, // Soft delete flag — records are never truly removed
        },
    },
    {
        timestamps: true,
    }
);

// ─── Indexes for query performance ────────────────────────────────────────
// These fields are frequently used in filters — indexing speeds up lookups significantly
FinancialRecordSchema.index({ type: 1 });
FinancialRecordSchema.index({ category: 1 });
FinancialRecordSchema.index({ date: -1 }); // -1 = descending, most recent first
FinancialRecordSchema.index({ createdBy: 1 });
FinancialRecordSchema.index({ isDeleted: 1 }); // Needed because every query filters this

// ─── Query Middleware: Auto-exclude soft-deleted records ──────────────────
// Any .find() call automatically ignores deleted records — no need to add it manually
FinancialRecordSchema.pre(/^find/, function (next) {
    this.where({ isDeleted: false });
    next();
});

module.exports = mongoose.model('FinancialRecord', FinancialRecordSchema);