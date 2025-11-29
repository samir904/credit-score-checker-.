// ROUTES/application.route.js

import { Router } from "express";
import asyncWrap from "../UTILS/asyncwrap.js";
import { isLoggedIn } from "../MIDDLEWARES/auth.middleware.js";
import {
    createApplication,
    getMyApplications,
    getApplicationById,
    deleteApplication,
    calculateCreditScore
} from "../CONTROLLERS/application.controller.js";

const router = Router();

// ============================================
// PUBLIC ROUTES (if needed)
// ============================================
// None for now - all require authentication

// ============================================
// PROTECTED ROUTES (Require Login)
// ============================================
router.use(asyncWrap(isLoggedIn)); // All routes below need authentication

// Create new loan application
router.post('/create', asyncWrap(createApplication));

// Calculate credit score for an application
router.post('/:id/calculate-score', asyncWrap(calculateCreditScore));

// Get all applications for logged-in user
router.get('/my-applications', asyncWrap(getMyApplications));

// Get single application by ID
router.get('/:id', asyncWrap(getApplicationById));

// Delete application
router.delete('/:id', asyncWrap(deleteApplication));

export default router;
