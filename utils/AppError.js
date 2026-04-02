/**
 * Custom error class that extends the built-in Error.
 * Allows us to attach an HTTP status code to any error we throw,
 * so our global error handler can send the right response.
 */
class AppError extends Error {
    constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;
        this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
        this.isOperational = true; // Marks this as a known, handled error

        Error.captureStackTrace(this, this.constructor);
    }
}

module.exports = AppError;