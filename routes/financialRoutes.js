const express = require('express');
const router = express.Router();
const {
    createRecord,
    getRecords,
    getRecordById,
    updateRecord,
    deleteRecord,
} = require('../controllers/financialController');
const { protect } = require('../middleware/auth');
const { checkRole } = require('../middleware/checkRole');

/**
 * RBAC MATRIX FOR FINANCIAL RECORDS:
 * ─────────────────────────────────────────────────────
 * Action          | Admin | Analyst | Viewer
 * ─────────────────────────────────────────────────────
 * Create record   |  ✅   |   ✅    |   ❌
 * Read records    |  ✅   |   ✅    |   ✅
 * Update record   |  ✅   |   ❌    |   ❌
 * Delete record   |  ✅   |   ❌    |   ❌
 * ─────────────────────────────────────────────────────
 *
 * protect middleware ALWAYS runs first on every route.
 * checkRole then checks if the authenticated user has the right role.
 */

// All routes require authentication
router.use(protect);

// Read — all authenticated roles can access
router.get('/', getRecords);
router.get('/:id', getRecordById);

// Create — Admin and Analyst only
router.post('/', checkRole('Admin', 'Analyst'), createRecord);

// Update — Admin only
router.put('/:id', checkRole('Admin'), updateRecord);

// Delete — Admin only (soft delete)
router.delete('/:id', checkRole('Admin'), deleteRecord);

module.exports = router;