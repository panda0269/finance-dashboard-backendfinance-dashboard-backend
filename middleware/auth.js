const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');

/**
 * PROTECT MIDDLEWARE
 * Runs before any protected route.
 * 1. Checks if a Bearer token exists in the Authorization header
 * 2. Verifies the token is valid and not tampered with
 * 3. Loads the user from DB and attaches them to req.user
 * 4. Blocks inactive users from accessing anything
 */
const protect = async (req, res, next) => {
    try {
        // ── 1. Extract token from Authorization header ──────────────────────
        let token;

        if (
            req.headers.authorization &&
            req.headers.authorization.startsWith('Bearer ')
        ) {
            token = req.headers.authorization.split(' ')[1]; // Get just the token part
        }

        if (!token) {
            return next(new AppError('You are not logged in. Please log in to continue.', 401));
        }

        // ── 2. Verify the token signature and expiry ────────────────────────
        // jwt.verify throws an error if token is invalid or expired
        // Those errors are caught by our global error handler in server.js
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // ── 3. Check if user still exists in DB ────────────────────────────
        // Token could be valid but user might have been deleted since then
        const currentUser = await User.findById(decoded.id).select('+role +status');

        if (!currentUser) {
            return next(new AppError('The user belonging to this token no longer exists.', 401));
        }

        // ── 4. Block inactive users ─────────────────────────────────────────
        if (currentUser.status === 'inactive') {
            return next(new AppError('Your account has been deactivated. Contact an admin.', 403));
        }

        // ── 5. Attach user to request object ────────────────────────────────
        // Every subsequent middleware and controller can now access req.user
        req.user = currentUser;
        next();

    } catch (error) {
        next(error); // Passes JWT errors to the global error handler
    }
};

module.exports = { protect };