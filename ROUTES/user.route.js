import { Router } from "express";
import asyncWrap from "../UTILS/asyncwrap.js";


import { changePassword, forgotPassword, 
    getprofile, login, logout, register,
     resetPassword, toggleProfileVisibility, 
     updateProfile } from "../CONTROLLERS/user.controller.js";
import { isLoggedIn } from "../MIDDLEWARES/auth.middleware.js";

const router=Router();

router.post('/register',asyncWrap(register));
router.post('/login',asyncWrap(login));
router.get('/logout',asyncWrap(logout));

router.use(asyncWrap(isLoggedIn));
router.get('/getprofile',asyncWrap(getprofile));
router.post('/reset',asyncWrap(forgotPassword));
router.post('/reset-password/:resetToken',asyncWrap(resetPassword))
router.post('/change-password',asyncWrap(changePassword));
router.post('/update',asyncWrap(updateProfile));

router.put('/toggle-profile-visibility',  asyncWrap(toggleProfileVisibility));

export default router;