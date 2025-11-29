// ROUTES/admin.route.js

import { Router } from "express";
import asyncWrap from "../UTILS/asyncwrap.js";
import { isLoggedIn, authorizeRoles } from "../MIDDLEWARES/auth.middleware.js";
import {
    getAllApplications,
    getApplicationStats,
    updateApplicationStatus,
    getFairnessAnalysis,
    getAllUsers,
    deleteUser,
    updateUserRole
} from "../CONTROLLERS/admin.controller.js";

const router = Router();

// ============================================
// ALL ROUTES REQUIRE ADMIN ROLE
// ============================================
router.use(asyncWrap(isLoggedIn));
router.use(authorizeRoles('ADMIN'));

// Applications management
router.get('/applications', asyncWrap(getAllApplications));
router.get('/applications/stats', asyncWrap(getApplicationStats));
router.put('/applications/:id/status', asyncWrap(updateApplicationStatus));

// Fairness analysis
router.get('/fairness-analysis', asyncWrap(getFairnessAnalysis));

// User management
router.get('/users', asyncWrap(getAllUsers));
router.delete('/users/:id', asyncWrap(deleteUser));

router.put(
    '/users/:id/role',
    asyncWrap(updateUserRole)
)
export default router;
