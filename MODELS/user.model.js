// MODELS/user.model.js

import { Schema, model } from "mongoose";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import crypto from "crypto";

const userSchema = new Schema({
    fullName: {
        type: String,
        required: true,
        trim: true,
        minlength: [3, 'Full name must be at least 3 characters long'],
        maxlength: [50, 'Full name must be less than 50 characters'],
        lowercase: true
    },
    email: {
        type: String,
        required: true,
        unique: true,  // ⚠️ This causes the warning - we'll fix it
        trim: true,
        match: [/^[^@]+@[^@]+\.[^@]+$/, "Please enter a valid email address"],
        lowercase: true
    },
    password: {
        type: String,
        required: true,
        minlength: [8, 'Password must be at least 8 characters long'],
        select: false,
    },
    role: {
        type: String,
        enum: ['USER', 'ADMIN'],
        default: 'USER'
    },
    isProfilePublic: {
        type: Boolean,
        default: true
    },
    forgotPasswordToken: {
        type: String
    },
    forgotPasswordExpiry: {
        type: Date
    },
    authProvider: {
        type: String,
        default: 'email'
    }
}, {
    timestamps: true
});

// ============================================
// INDEXES
// ✅ REMOVED email index here (it's in schema definition as unique: true)
// ============================================
userSchema.index({ role: 1 });
userSchema.index({ forgotPasswordToken: 1 });

// ============================================
// PRE-SAVE HOOK (Hash Password)
// ✅ MODERN MONGOOSE - NO next() CALLBACK
// ============================================
userSchema.pre('save', async function() {
    // Only hash password if it's modified
    if (!this.isModified('password')) {
        return;
    }

    // Hash the password
    this.password = await bcrypt.hash(this.password, 10);
});

// ============================================
// INSTANCE METHODS
// ============================================

// Generate JWT Token
userSchema.methods.generateJWTToken = function() {
    return jwt.sign(
        {
            id: this._id,
            email: this.email,
            role: this.role
        },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRY || '7d'
        }
    );
};

// Compare Password
userSchema.methods.comparePassword = async function(plainTextPassword) {
    return await bcrypt.compare(plainTextPassword, this.password);
};

// Generate Password Reset Token
userSchema.methods.generatePasswordResetToken = function() {
    const resetToken = crypto.randomBytes(20).toString('hex');
    
    this.forgotPasswordToken = crypto
        .createHash('sha256')
        .update(resetToken)
        .digest('hex');
    
    this.forgotPasswordExpiry = Date.now() + 15 * 60 * 1000; // 15 minutes
    
    return resetToken;
};

// ============================================
// EXPORT MODEL
// ============================================
const User = model('User', userSchema);

export default User;
