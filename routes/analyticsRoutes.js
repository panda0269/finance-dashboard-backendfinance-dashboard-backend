const express = require('express');
const router = express.Router();
const {
    getDashboard,
    getOverview,
    getCategoryBreakdown,
    getMonthlyTrend,
    getWeeklyTrend,
    getRecentActivity,
} = require('../controllers/analyticsController');
const { protect } = require('../middleware/auth');
const { checkRole } = require('../middleware/checkRole');

/**
 * ANALYTICS RBAC MATRIX:
 * ──────────────────────────────────────────────────────
 * Endpoint            | Admin | Analyst | Viewer
 * ──────────────────────────────────────────────────────
 * GET /dashboard      |  ✅   |   ✅    |   ❌
 * GET /overview       |  ✅   |   ✅    |   ✅
 * GET /categories     |  ✅   |   ✅    |   ❌
 * GET /monthly        |  ✅   |   ✅    |   ❌
 * GET /weekly         |  ✅   |   ✅    |   ❌
 * GET /recent         |  ✅   |   ✅    |   ✅
 * ──────────────────────────────────────────────────────
 */

// All analytics routes require authentication
router.use(protect);

// Viewer can access these
router.get('/overview', getOverview);
router.get('/recent', getRecentActivity);

// Admin and Analyst only
router.get('/dashboard', checkRole('Admin', 'Analyst'), getDashboard);
router.get('/categories', checkRole('Admin', 'Analyst'), getCategoryBreakdown);
router.get('/monthly', checkRole('Admin', 'Analyst'), getMonthlyTrend);
router.get('/weekly', checkRole('Admin', 'Analyst'), getWeeklyTrend);

module.exports = router;