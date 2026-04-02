const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Name is required'],
            trim: true,
            minlength: [2, 'Name must be at least 2 characters'],
            maxlength: [50, 'Name cannot exceed 50 characters'],
        },

        email: {
            type: String,
            required: [true, 'Email is required'],
            unique: true, // Creates a unique index in MongoDB automatically
            lowercase: true, // Normalizes email to avoid case-sensitivity issues
            trim: true,
            match: [
                /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
                'Please provide a valid email address',
            ],
        },

        password: {
            type: String,
            required: [true, 'Password is required'],
            minlength: [6, 'Password must be at least 6 characters'],
            select: false, // Never return password in queries by default — security measure
        },

        role: {
            type: String,
            enum: {
                values: ['Admin', 'Analyst', 'Viewer'],
                message: 'Role must be Admin, Analyst, or Viewer',
            },
            default: 'Viewer', // Safest default — least privilege principle
        },

        status: {
            type: String,
            enum: {
                values: ['active', 'inactive'],
                message: 'Status must be active or inactive',
            },
            default: 'active',
        },
    },
    {
        timestamps: true, // Auto-adds createdAt and updatedAt fields
    }
);

// ─── Pre-save Hook: Hash password before storing ───────────────────────────
// Only runs when the password field is new or modified — avoids double hashing
UserSchema.pre('save', async function (next) {
    if (!this.isModified('password')) return next();

    const salt = await bcrypt.genSalt(12); // 12 rounds = strong but not too slow
    this.password = await bcrypt.hash(this.password, salt);
    next();
});

// ─── Instance Method: Compare entered password with stored hash ────────────
UserSchema.methods.comparePassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

// ─── Instance Method: Get safe user object (no password) ──────────────────
UserSchema.methods.toSafeObject = function () {
    const userObject = this.toObject();
    delete userObject.password;
    return userObject;
};

module.exports = mongoose.model('User', UserSchema);