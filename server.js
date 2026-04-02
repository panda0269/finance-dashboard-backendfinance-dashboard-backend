require('dotenv').config(); // Must be first — loads .env before anything else
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');

const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const financialRoutes = require('./routes/financialRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const { sendError } = require('./utils/responseHandler');

const app = express();

// ─── Connect to Database ───────────────────────────────────────────────────
connectDB();

// ─── Global Middleware ─────────────────────────────────────────────────────
app.use(helmet());           // Sets secure HTTP headers
app.use(cors());             // Allows cross-origin requests (for frontend)
app.use(express.json());     // Parses incoming JSON request bodies
app.use(morgan('dev'));       // Logs every request to the terminal (great for debugging)

// ─── Routes ───────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/financial', financialRoutes);
app.use('/api/analytics', analyticsRoutes);

// ─── Health Check ─────────────────────────────────────────────────────────
app.get('/', (req, res) => {
    res.json({ success: true, message: 'Finance Backend API is running 🚀' });
});

// ─── 404 Handler (catches undefined routes) ────────────────────────────────
app.use((req, res) => {
    sendError(res, 404, `Route ${req.originalUrl} not found`);
});

// ─── Global Error Handler ─────────────────────────────────────────────────
// Must have 4 parameters — Express identifies this as an error handler
app.use((err, req, res, next) => {
    console.error('💥 ERROR:', err);

    // Handle Mongoose validation errors
    if (err.name === 'ValidationError') {
        const messages = Object.values(err.errors).map((e) => e.message);
        return sendError(res, 400, 'Validation failed', messages);
    }

    // Handle duplicate key errors (e.g., duplicate email)
    if (err.code === 11000) {
        const field = Object.keys(err.keyValue)[0];
        return sendError(res, 409, `${field} already exists`);
    }

    // Handle JWT errors
    if (err.name === 'JsonWebTokenError') {
        return sendError(res, 401, 'Invalid token');
    }

    if (err.name === 'TokenExpiredError') {
        return sendError(res, 401, 'Token has expired');
    }

    // Handle our custom AppError
    if (err.isOperational) {
        return sendError(res, err.statusCode, err.message);
    }

    // Fallback for unexpected errors
    sendError(res, 500, 'Something went wrong on the server');
});

// ─── Start Server ──────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});