const analyticsService = require('../services/analyticsService');
const { sendSuccess } = require('../utils/responseHandler');
const AppError = require('../utils/AppError');

/**
 * GET /api/analytics/dashboard
 * Returns the complete dashboard payload in one request.
 * Admin and Analyst only.
 */
const getDashboard = async (req, res, next) => {
    try {
        const data = await analyticsService.getDashboardSummary();
        sendSuccess(res, 200, 'Dashboard data retrieved successfully', data);
    } catch (err) {
        next(err);
    }
};

/**
 * GET /api/analytics/overview
 * Total income, expenses, and net balance.
 * All authenticated roles.
 */
const getOverview = async (req, res, next) => {
    try {
        const data = await analyticsService.getOverviewSummary();
        sendSuccess(res, 200, 'Overview summary retrieved', data);
    } catch (err) {
        next(err);
    }
};

/**
 * GET /api/analytics/categories
 * Category-wise breakdown.
 * Admin and Analyst only.
 */
const getCategoryBreakdown = async (req, res, next) => {
    try {
        const data = await analyticsService.getCategoryBreakdown();
        sendSuccess(res, 200, 'Category breakdown retrieved', data);
    } catch (err) {
        next(err);
    }
};

/**
 * GET /api/analytics/monthly?months=12
 * Monthly trend. Optional ?months query param (default 12).
 * Admin and Analyst only.
 */
const getMonthlyTrend = async (req, res, next) => {
    try {
        const months = parseInt(req.query.months) || 12;

        if (months < 1 || months > 24) {
            return next(new AppError('Months parameter must be between 1 and 24.', 400));
        }

        const data = await analyticsService.getMonthlyTrend(months);
        sendSuccess(res, 200, 'Monthly trend retrieved', data);
    } catch (err) {
        next(err);
    }
};

/**
 * GET /api/analytics/weekly?weeks=8
 * Weekly trend. Optional ?weeks query param (default 8).
 * Admin and Analyst only.
 */
const getWeeklyTrend = async (req, res, next) => {
    try {
        const weeks = parseInt(req.query.weeks) || 8;

        if (weeks < 1 || weeks > 52) {
            return next(new AppError('Weeks parameter must be between 1 and 52.', 400));
        }

        const data = await analyticsService.getWeeklyTrend(weeks);
        sendSuccess(res, 200, 'Weekly trend retrieved', data);
    } catch (err) {
        next(err);
    }
};

/**
 * GET /api/analytics/recent?limit=10
 * Recent activity feed.
 * All authenticated roles.
 */
const getRecentActivity = async (req, res, next) => {
    try {
        const limit = parseInt(req.query.limit) || 10;

        if (limit < 1 || limit > 50) {
            return next(new AppError('Limit must be between 1 and 50.', 400));
        }

        const data = await analyticsService.getRecentActivity(limit);
        sendSuccess(res, 200, 'Recent activity retrieved', { count: data.length, records: data });
    } catch (err) {
        next(err);
    }
};

module.exports = {
    getDashboard,
    getOverview,
    getCategoryBreakdown,
    getMonthlyTrend,
    getWeeklyTrend,
    getRecentActivity,
};