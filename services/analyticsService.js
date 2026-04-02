const FinancialRecord = require('../models/FinancialRecord');

/**
 * OVERVIEW SUMMARY
 * Uses a single aggregation pipeline to compute totals.
 * $group with null groups ALL documents together.
 * $cond checks the type field to decide which accumulator to add to.
 *
 * This is far more efficient than running two separate queries.
 */
const getOverviewSummary = async () => {
    const result = await FinancialRecord.aggregate([
        {
            $match: { isDeleted: false }, // Must manually filter here — pre-find hooks don't apply to aggregations
        },
        {
            $group: {
                _id: null, // null means group ALL documents into one
                totalIncome: {
                    $sum: {
                        $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0],
                        // If type is 'income', add the amount. Otherwise add 0.
                    },
                },
                totalExpenses: {
                    $sum: {
                        $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0],
                    },
                },
                totalRecords: { $sum: 1 }, // Count every matched document
                avgTransactionAmount: { $avg: '$amount' },
            },
        },
        {
            $project: {
                _id: 0, // Remove the _id field from output
                totalIncome: { $round: ['$totalIncome', 2] },
                totalExpenses: { $round: ['$totalExpenses', 2] },
                netBalance: {
                    $round: [{ $subtract: ['$totalIncome', '$totalExpenses'] }, 2],
                },
                totalRecords: 1,
                avgTransactionAmount: { $round: ['$avgTransactionAmount', 2] },
            },
        },
    ]);

    // If no records exist yet, return zeros instead of an empty array
    return (
        result[0] || {
            totalIncome: 0,
            totalExpenses: 0,
            netBalance: 0,
            totalRecords: 0,
            avgTransactionAmount: 0,
        }
    );
};

/**
 * CATEGORY-WISE BREAKDOWN
 * Groups records by category, computes income and expense totals per category,
 * and sorts by total descending so the most active categories appear first.
 */
const getCategoryBreakdown = async () => {
    const result = await FinancialRecord.aggregate([
        {
            $match: { isDeleted: false },
        },
        {
            $group: {
                _id: '$category', // One group per unique category value
                totalIncome: {
                    $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] },
                },
                totalExpenses: {
                    $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] },
                },
                count: { $sum: 1 },
            },
        },
        {
            $project: {
                _id: 0,
                category: '$_id', // Rename _id to category for cleaner output
                totalIncome: { $round: ['$totalIncome', 2] },
                totalExpenses: { $round: ['$totalExpenses', 2] },
                net: {
                    $round: [{ $subtract: ['$totalIncome', '$totalExpenses'] }, 2],
                },
                count: 1,
            },
        },
        {
            $sort: { totalExpenses: -1 }, // Highest spenders first
        },
    ]);

    return result;
};

/**
 * MONTHLY TREND DATA
 * Groups records by year + month, returning 12 months of trend data by default.
 * Used to draw line/bar charts on the frontend dashboard.
 *
 * $dateToString formats the date field into "YYYY-MM" strings for grouping.
 */
const getMonthlyTrend = async (months = 12) => {
    // Calculate the start date for the trend window
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months + 1);
    startDate.setDate(1); // Start from the 1st of that month
    startDate.setHours(0, 0, 0, 0);

    const result = await FinancialRecord.aggregate([
        {
            $match: {
                isDeleted: false,
                date: { $gte: startDate }, // Only look at records in our window
            },
        },
        {
            $group: {
                _id: {
                    year: { $year: '$date' },
                    month: { $month: '$date' },
                    // $year and $month are MongoDB date operators
                },
                totalIncome: {
                    $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] },
                },
                totalExpenses: {
                    $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] },
                },
                count: { $sum: 1 },
            },
        },
        {
            $project: {
                _id: 0,
                year: '$_id.year',
                month: '$_id.month',
                // Build a readable label like "2024-03"
                period: {
                    $dateToString: {
                        format: '%Y-%m',
                        date: {
                            $dateFromParts: { year: '$_id.year', month: '$_id.month', day: 1 },
                        },
                    },
                },
                totalIncome: { $round: ['$totalIncome', 2] },
                totalExpenses: { $round: ['$totalExpenses', 2] },
                netBalance: {
                    $round: [{ $subtract: ['$totalIncome', '$totalExpenses'] }, 2],
                },
                count: 1,
            },
        },
        {
            $sort: { year: 1, month: 1 }, // Chronological order for charts
        },
    ]);

    return result;
};

/**
 * RECENT ACTIVITY
 * Returns the most recent N records with creator info populated.
 * Used for the "recent transactions" widget on the dashboard.
 */
const getRecentActivity = async (limit = 10) => {
    const records = await FinancialRecord.find({ isDeleted: false })
        .populate('createdBy', 'name email')
        .sort({ createdAt: -1 }) // Most recently created first
        .limit(parseInt(limit));

    return records;
};

/**
 * WEEKLY TREND
 * Groups records by ISO week number for the current year.
 * Useful for short-term trend analysis.
 */
const getWeeklyTrend = async (weeks = 8) => {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - weeks * 7);
    startDate.setHours(0, 0, 0, 0);

    const result = await FinancialRecord.aggregate([
        {
            $match: {
                isDeleted: false,
                date: { $gte: startDate },
            },
        },
        {
            $group: {
                _id: {
                    year: { $year: '$date' },
                    week: { $isoWeek: '$date' }, // ISO week number (1–53)
                },
                totalIncome: {
                    $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] },
                },
                totalExpenses: {
                    $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] },
                },
                count: { $sum: 1 },
            },
        },
        {
            $project: {
                _id: 0,
                year: '$_id.year',
                week: '$_id.week',
                period: {
                    $concat: [
                        { $toString: '$_id.year' },
                        '-W',
                        {
                            $cond: [
                                { $lt: ['$_id.week', 10] },
                                { $concat: ['0', { $toString: '$_id.week' }] },
                                { $toString: '$_id.week' },
                            ],
                        },
                    ],
                },
                totalIncome: { $round: ['$totalIncome', 2] },
                totalExpenses: { $round: ['$totalExpenses', 2] },
                netBalance: {
                    $round: [{ $subtract: ['$totalIncome', '$totalExpenses'] }, 2],
                },
                count: 1,
            },
        },
        {
            $sort: { year: 1, week: 1 },
        },
    ]);

    return result;
};

/**
 * FULL DASHBOARD — combines all the above into ONE response
 * This is what the frontend dashboard calls on load.
 * Promise.all runs all queries in PARALLEL, not sequentially.
 */
const getDashboardSummary = async () => {
    const [overview, categoryBreakdown, monthlyTrend, weeklyTrend, recentActivity] =
        await Promise.all([
            getOverviewSummary(),
            getCategoryBreakdown(),
            getMonthlyTrend(12),
            getWeeklyTrend(8),
            getRecentActivity(10),
        ]);

    return {
        overview,
        categoryBreakdown,
        monthlyTrend,
        weeklyTrend,
        recentActivity,
    };
};

module.exports = {
    getDashboardSummary,
    getOverviewSummary,
    getCategoryBreakdown,
    getMonthlyTrend,
    getWeeklyTrend,
    getRecentActivity,
};