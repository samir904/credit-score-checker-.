import User from "../MODELS/user.model.js";
import Apperror from "../UTILS/error.util.js";
import crypto from "crypto"
import mongoose from "mongoose";
import jwt from 'jsonwebtoken'
import { sendEmail } from "../UTILS/sendemail.js";
import{getResetPasswordEmailHtml} from '../UTILS/sendemail.js'

import { cookieoptions } from "../UTILS/cookieOption.js";


export const register=async(req,res,next)=>{

    const{fullName,email,password}=req.body;
    if(!fullName||!email||!password){
        return next(new Apperror('All fields are required',400));
    }

    const userExist=await User.findOne({email});
    if(userExist){
        return next(new Apperror('Email already registered',400));
    }

    const user=await User.create({
        fullName,
        email,
        password,
    })

    if(!user){
        return next(new Apperror('Registration failed please try again!',500));
    }

    await user.save();
    user.password=undefined;

    const token=await user.generateJWTToken();
    res.cookie('token',token,cookieoptions);

    res.status(201).json({
        success:true,
        message:`welcome to credit score chceker! ${user.fullName} `,
        data:user
    })
}

export const login=async(req,res,next)=>{
    const{email,password}=req.body;
    if(!email||!password){
        return next(new Apperror("All fields are required",400))
    }

    const user=await User.findOne({email})
    .select('+password')

    if(!user){
        return next(new Apperror("email id is not registered  please try again!",400));
    }
    if(!user||!await user.comparePassword(password)){
        return next(new Apperror("email or password does not match please try again!",400))
    }
    const token=await user.generateJWTToken();
    user.password=undefined;
    res.cookie("token",token,cookieoptions)

    res.status(200).json({
        success:true,
        message:`Welcome back! ${user.fullName} 🎉`,
        data:user
    })
}

export const logout = async (req, res, next) => {
    try {
        // ✅ Get token to check if user was logged in
        const { token } = req.cookies;
        
        // If token exists, try to decode and remove session
        if (token) {
            try {
                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                sessionTracker.removeSession(decoded.id);
            } catch (error) {
                // Token invalid but still clear cookie
                console.log('Invalid token during logout, clearing anyway');
            }
        }
        
        // ✅ Always clear cookie (even if token was invalid)
        res.clearCookie('token', {
            secure: process.env.NODE_ENV === "production",
            httpOnly: true,
            sameSite: process.env.NODE_ENV === "production" ? "None" : "Lax",
            path: "/"
        });
        
        res.status(200).json({
            success: true,
            message: "Logged out successfully"
        });
    } catch (error) {
        return next(new Apperror(error.message || "Logout failed", 500));
    }
};

export const getprofile=async(req,res,next)=>{
    const userId=req.user.id;
    const user=await User.findById(userId);
    if(!user){
        return next(new Apperror('operation failed please try again!'));
    }
    res.status(200).json({
        success:true,
        message:'Your details',
        data:user
    })
}

export const forgotPassword=async(req,res,next)=>{
    const {email}=req.body;
    
    if(!email){
        return next(new Apperror('Email is required', 400));
    }
    const user = await User.findOne({ email });
  if (!user) {
    return next(new Apperror('Email not registered please try again!', 400));
  }
try {
    const resetToken = await user.generatePasswordResetToken();
    await user.save({ validateBeforeSave: false });

    const resetPasswordUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;
    const subject = 'Password Reset Request';

    const message = getResetPasswordEmailHtml(resetPasswordUrl);

    await sendEmail(email, subject, message);

    res.status(200).json({
      success: true,
      message: `Reset password link sent to ${email} successfully`,
    });
  } catch (error) {
    user.forgotPasswordToken = undefined;
    user.forgotPasswordExpiry = undefined;
    await user.save({ validateBeforeSave: false });

    return next(new Apperror('Failed to send reset password email please try again!', 500));
  }
};

export const resetPassword=async(req,res,next)=>{

    const {resetToken}=req.params;
    const{password}=req.body;
    if(!password){
        return next(new Apperror("Password is required",400))
    }
    const forgotPasswordToken=crypto
    .createHash("sha256")
    .update(resetToken)
    .digest("hex");
 const user=await User.findOne({
        forgotPasswordToken,
        forgotPasswordExpiry:{$gt:Date.now()},
    })
    if(!user){
        return next(new Apperror("Link is broken or expired please try again!",400))
    }
    user.password=password;
    user.forgotPasswordToken=undefined;
    user.forgotPasswordExpiry=undefined;

    await user.save();

    res.status(200).json({
        success:true,
        message:"Password changed successfully"
    })
}
export const changePassword = async (req, res, next) => {
    const{oldPassword,newPassword}=req.body;
    const userId=req.user.id;
    if(!oldPassword||!newPassword){
        return next(new Apperror("All fields are required",400))
    }
    const user=await User.findById(userId).select('+password');
    if(!user){
        return next(new Apperror("user not exist",400))
    }

    const isValidPassword=await user.comparePassword(oldPassword);
    if(!isValidPassword){
        return next(new Apperror("Invalid old password",400))
    }
    user.password=newPassword;
    await user.save();
    user.password=undefined;

    res.status(200).json({
        success:true,
        message:"password changed successfully",

    })
}

export const updateProfile=async(req,res,next)=>{
    const{fullName}=req.body;
    if(!fullName){
   return next(new Apperror("Full name is required",400))
    }
    const userId=req.user.id;
    const user=await User.findById(userId);
    if(!user){
        return next(new Apperror("user not found please try again",400))
    }
    if(fullName){
        user.fullName=fullName;
    }
     await user.save();

    res.status(200).json({
        success:true,
        message:"Profile updated successfully!",
        data:user
    })
}

export const toggleProfileVisibility=async(req,res,next)=>{
    const userId=req.user.id;

    const user=await User.findById(userId);

    if(!user){
        return next(new Apperror('user not found ',404));
    }

    user.isProfilePublic=!user.isProfilePublic;
    await user.save();
    res.status(200).json({
        success: true,
        message: `Profile is now ${user.isProfilePublic ? 'public' : 'private'}`,
        data: { isProfilePublic: user.isProfilePublic }
    });
}
