import express from "express";
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import errorMiddleware from "./MIDDLEWARES/error.middleware.js";

import userRoute from './ROUTES/user.route.js'
import applicationRoute from './ROUTES/application.route.js';  // 🔥 NEW
import adminRoute from './ROUTES/admin.route.js';              // 🔥 NEW

const app = express();

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());
app.use(morgan('dev'));

app.use(
    cors({
        origin: process.env.FRONTEND_URL || 'http://localhost:5173',  // ✅ Vite default port
        credentials: true,  // ✅ Fixed typo from "Credential"
        methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"],
        exposedHeaders: ["set-cookie"]  // ✅ Important for cookies
    })
);

// Handle preflight requests
// app.options('*', cors());  // ✅ Enable pre-flight across all routes



app.get('/health',(req,res)=>{
    res.status(200).json({
        success:'true',
        message:'health check! '
    })
})

app.use('/api/v1/user',userRoute);
app.use('/api/v1/applications', applicationRoute);  // 🔥 NEW
app.use('/api/v1/admin', adminRoute);                // 🔥 NEW

app.use(errorMiddleware)//error middleware

export default app;