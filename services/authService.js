const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');

/**
 * Generates a signed JWT token for a given user ID.
 * The token embeds the user's ID so we can look them up on every request.
 */
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    });
};

/**
 * REGISTER SERVICE
 * Validates that email is not already taken, then creates the user.
 * Password hashing happens automatically via the pre-save hook in User model.
 */
const registerUser = async ({ name, email, password, role }) => {
    // Check for duplicate email before attempting to save
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
        throw new AppError('An account with this email already exists.', 409);
    }

    const user = await User.create({ name, email, password, role });
    const token = generateToken(user._id);

    return { user: user.toSafeObject(), token };
};

/**
 * LOGIN SERVICE
 * Finds user by email (explicitly selecting password since it's hidden by default),
 * then compares the entered password against the stored bcrypt hash.
 */
const loginUser = async ({ email, password }) => {
    // Must use .select('+password') because password has select:false in schema
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

    if (!user) {
        // Use a vague error message — don't reveal whether email exists
        throw new AppError('Invalid email or password.', 401);
    }

    if (user.status === 'inactive') {
        throw new AppError('Your account has been deactivated. Contact an admin.', 403);
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
        throw new AppError('Invalid email or password.', 401);
    }

    const token = generateToken(user._id);

    return { user: user.toSafeObject(), token };
};

/**
 * GET ALL USERS (Admin only)
 * Returns all users excluding their passwords.
 */
const getAllUsers = async () => {
    const users = await User.find({}).select('-password');
    return users;
};

/**
 * UPDATE USER STATUS (Admin only)
 * Allows an admin to activate or deactivate any user account.
 */
const updateUserStatus = async (userId, status) => {
    const user = await User.findByIdAndUpdate(
        userId,
        { status },
        { new: true, runValidators: true } // new:true returns updated doc, not original
    ).select('-password');

    if (!user) {
        throw new AppError('No user found with that ID.', 404);
    }

    return user;
};

/**
 * UPDATE USER ROLE (Admin only)
 */
const updateUserRole = async (userId, role) => {
    const user = await User.findByIdAndUpdate(
        userId,
        { role },
        { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
        throw new AppError('No user found with that ID.', 404);
    }

    return user;
};

module.exports = {
    registerUser,
    loginUser,
    getAllUsers,
    updateUserStatus,
    updateUserRole,
};