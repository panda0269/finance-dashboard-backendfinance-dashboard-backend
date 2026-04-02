const AppError = require('../utils/AppError');

/**
 * CHECKROLE MIDDLEWARE (Role-Based Access Control)
 *
 * Usage in routes:  checkRole('Admin', 'Analyst')
 * This is a middleware FACTORY — it returns a middleware function.
 * The ...roles spread lets you pass one or many allowed roles.
 *
 * Flow: protect() runs first (sets req.user), then checkRole() checks the role.
 * Always use protect BEFORE checkRole in route definitions.
 */
const checkRole = (...roles) => {
    return (req, res, next) => {
        // req.user is guaranteed to exist because protect() runs before this
        if (!roles.includes(req.user.role)) {
            return next(
                new AppError(
                    `Access denied. Your role (${req.user.role}) is not authorized to perform this action.`,
                    403
                )
            );
        }
        next();
    };
};

module.exports = { checkRole };