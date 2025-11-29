// CONTROLLERS/application.controller.js

import Application from "../MODELS/application.model.js";
import CreditScore from "../MODELS/creditScore.model.js";
import Apperror from "../UTILS/error.util.js";
import creditScoringEngine from "../UTILS/creditScoringEngine.js";

/**
 * ============================================
 * CREATE NEW APPLICATION
 * POST /api/v1/applications/create
 * ============================================
 */
export const createApplication = async (req, res, next) => {
    const userId = req.user.id;
    
    const {
        applicantName,
        age,
        gender,
        maritalStatus,
        annualIncome,
        monthlyDebt,
        employmentStatus,
        employmentYears,
        creditHistoryYears,
        existingLoans,
        hasDefaultHistory,
        loanAmount,
        loanPurpose,
        loanTenure,
        hasCollateral,
        collateralValue,
        homeOwnership
    } = req.body;

    // Validate required fields
    if (!applicantName || !age || !gender || !annualIncome || 
        !employmentStatus || !loanAmount || !loanPurpose || !loanTenure) {
        return next(new Apperror('Please fill all required fields', 400));
    }

    // Validate age
    if (age < 18) {
        return next(new Apperror('Applicant must be at least 18 years old', 400));
    }

    // Validate loan amount
    if (loanAmount < 1000 || loanAmount > 10000000) {
        return next(new Apperror('Loan amount must be between ₹1,000 and ₹1,00,00,000', 400));
    }

    try {
        // Create application
        const application = await Application.create({
            userId,
            applicantName,
            age,
            gender,
            maritalStatus,
            annualIncome,
            monthlyDebt: monthlyDebt || 0,
            employmentStatus,
            employmentYears: employmentYears || 0,
            creditHistoryYears: creditHistoryYears || 0,
            existingLoans: existingLoans || 0,
            hasDefaultHistory: hasDefaultHistory || false,
            loanAmount,
            loanPurpose,
            loanTenure,
            hasCollateral: hasCollateral || false,
            collateralValue: collateralValue || 0,
            homeOwnership: homeOwnership || 'RENT',
            status: 'SUBMITTED'
        });

        if (!application) {
            return next(new Apperror('Failed to create application. Please try again!', 500));
        }

        res.status(201).json({
            success: true,
            message: 'Application created successfully. You can now calculate the credit score.',
            data: application
        });

    } catch (error) {
        return next(new Apperror(error.message || 'Failed to create application', 500));
    }
};

/**
 * ============================================
 * CALCULATE CREDIT SCORE
 * POST /api/v1/applications/:id/calculate-score
 * ============================================
 */
export const calculateCreditScore = async (req, res, next) => {
    const { id } = req.params;
    const userId = req.user.id;

    try {
        // Find application
        const application = await Application.findById(id);

        if (!application) {
            return next(new Apperror('Application not found', 404));
        }

        // Check ownership
        if (application.userId.toString() !== userId) {
            return next(new Apperror('Unauthorized: This is not your application', 403));
        }

        // Check if already calculated
        if (application.creditScore) {
            return res.status(200).json({
                success: true,
                message: 'Credit score already calculated',
                data: application
            });
        }

        // 🔥 CALCULATE CREDIT SCORE USING ENGINE
        const scoreResult = creditScoringEngine.calculateCreditScore({
            annualIncome: application.annualIncome,
            monthlyDebt: application.monthlyDebt,
            employmentStatus: application.employmentStatus,
            employmentYears: application.employmentYears,
            creditHistoryYears: application.creditHistoryYears,
            existingLoans: application.existingLoans,
            hasDefaultHistory: application.hasDefaultHistory,
            loanAmount: application.loanAmount,
            loanPurpose: application.loanPurpose,
            hasCollateral: application.hasCollateral,
            collateralValue: application.collateralValue,
            homeOwnership: application.homeOwnership
        });

        // Update application with results
        application.creditScore = scoreResult.creditScore;
        application.decision = scoreResult.decision;
        application.riskLevel = scoreResult.riskLevel;
        application.recommendation = scoreResult.recommendation;
        application.defaultProbability = scoreResult.defaultProbability;
        application.scoringFactors = scoreResult.scoringFactors;
        application.explanation = scoreResult.explanation;
        application.status = 'COMPLETED';

        await application.save();

        // Save to CreditScore history
        await CreditScore.create({
            applicationId: application._id,
            userId: userId,
            score: scoreResult.creditScore,
            decision: scoreResult.decision,
            factors: scoreResult.scoringFactors.map(f => ({
                name: f.factor,
                value: parseInt(f.impact),
                weight: f.weight,
                impact: f.description
            }))
        });

        res.status(200).json({
            success: true,
            message: 'Credit score calculated successfully!',
            data: application
        });

    } catch (error) {
        return next(new Apperror(error.message || 'Failed to calculate credit score', 500));
    }
};

/**
 * ============================================
 * GET MY APPLICATIONS
 * GET /api/v1/applications/my-applications
 * ============================================
 */
export const getMyApplications = async (req, res, next) => {
    const userId = req.user.id;
    const { page = 1, limit = 10, status, decision } = req.query;

    try {
        const filter = { userId };

        // Optional filters
        if (status) filter.status = status;
        if (decision) filter.decision = decision;

        const applications = await Application.find(filter)
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit)
            .select('-explanation'); // Exclude long explanation field

        const count = await Application.countDocuments(filter);

        res.status(200).json({
            success: true,
            message: 'Applications retrieved successfully',
            data: applications,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(count / limit),
                totalApplications: count
            }
        });

    } catch (error) {
        return next(new Apperror(error.message || 'Failed to get applications', 500));
    }
};

/**
 * ============================================
 * GET APPLICATION BY ID
 * GET /api/v1/applications/:id
 * ============================================
 */
export const getApplicationById = async (req, res, next) => {
    const { id } = req.params;
    const userId = req.user.id;

    try {
        const application = await Application.findById(id);

        if (!application) {
            return next(new Apperror('Application not found', 404));
        }

        // Check ownership (users can only view their own applications)
        if (application.userId.toString() !== userId && req.user.role !== 'ADMIN') {
            return next(new Apperror('Unauthorized: You cannot view this application', 403));
        }

        res.status(200).json({
            success: true,
            message: 'Application retrieved successfully',
            data: application
        });

    } catch (error) {
        return next(new Apperror(error.message || 'Failed to get application', 500));
    }
};

/**
 * ============================================
 * DELETE APPLICATION
 * DELETE /api/v1/applications/:id
 * ============================================
 */
export const deleteApplication = async (req, res, next) => {
    const { id } = req.params;
    const userId = req.user.id;

    try {
        const application = await Application.findById(id);

        if (!application) {
            return next(new Apperror('Application not found', 404));
        }

        // Check ownership
        if (application.userId.toString() !== userId && req.user.role !== 'ADMIN') {
            return next(new Apperror('Unauthorized: You cannot delete this application', 403));
        }

        await Application.findByIdAndDelete(id);

        // Also delete from credit score history
        await CreditScore.deleteMany({ applicationId: id });

        res.status(200).json({
            success: true,
            message: 'Application deleted successfully'
        });

    } catch (error) {
        return next(new Apperror(error.message || 'Failed to delete application', 500));
    }
};
