// CONTROLLERS/admin.controller.js

import Application from "../MODELS/application.model.js";
import User from "../MODELS/user.model.js";
import CreditScore from "../MODELS/creditScore.model.js";
import Apperror from "../UTILS/error.util.js";

/**
 * ============================================
 * GET ALL APPLICATIONS (Admin)
 * GET /api/v1/admin/applications
 * ============================================
 */
export const getAllApplications = async (req, res, next) => {
    const { 
        page = 1, 
        limit = 20, 
        status, 
        decision, 
        riskLevel,
        sortBy = 'createdAt',
        order = 'desc'
    } = req.query;

    try {
        const filter = {};

        // Optional filters
        if (status) filter.status = status;
        if (decision) filter.decision = decision;
        if (riskLevel) filter.riskLevel = riskLevel;

        const sortOrder = order === 'desc' ? -1 : 1;
        const sortOptions = { [sortBy]: sortOrder };

        const applications = await Application.find(filter)
            .populate('userId', 'fullName email')
            .sort(sortOptions)
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const count = await Application.countDocuments(filter);

        res.status(200).json({
            success: true,
            message: 'Applications retrieved successfully',
            data: applications,
            pagination: {
                currentPage: parseInt(page),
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
 * GET APPLICATION STATISTICS
 * GET /api/v1/admin/applications/stats
 * ============================================
 */
export const getApplicationStats = async (req, res, next) => {
    try {
        // Total applications
        const totalApplications = await Application.countDocuments();

        // By decision
        const approvedCount = await Application.countDocuments({ decision: 'APPROVED' });
        const rejectedCount = await Application.countDocuments({ decision: 'REJECTED' });
        const conditionalCount = await Application.countDocuments({ decision: 'CONDITIONAL' });
        const pendingCount = await Application.countDocuments({ decision: 'PENDING' });

        // By risk level
        const lowRiskCount = await Application.countDocuments({ riskLevel: 'LOW' });
        const mediumRiskCount = await Application.countDocuments({ riskLevel: 'MEDIUM' });
        const highRiskCount = await Application.countDocuments({ riskLevel: 'HIGH' });

        // Average credit score
        const avgScoreResult = await Application.aggregate([
            { $match: { creditScore: { $exists: true } } },
            { $group: { _id: null, avgScore: { $avg: '$creditScore' } } }
        ]);
        const averageCreditScore = avgScoreResult.length > 0 
            ? Math.round(avgScoreResult[0].avgScore) 
            : 0;

        // Total loan amount requested
        const totalLoanAmountResult = await Application.aggregate([
            { $group: { _id: null, total: { $sum: '$loanAmount' } } }
        ]);
        const totalLoanAmount = totalLoanAmountResult.length > 0 
            ? totalLoanAmountResult[0].total 
            : 0;

        // Applications by month (last 6 months)
        const sixMonthsAgo = new Date();
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

        const applicationsByMonth = await Application.aggregate([
            { $match: { createdAt: { $gte: sixMonthsAgo } } },
            {
                $group: {
                    _id: {
                        year: { $year: '$createdAt' },
                        month: { $month: '$createdAt' }
                    },
                    count: { $sum: 1 }
                }
            },
            { $sort: { '_id.year': 1, '_id.month': 1 } }
        ]);

        res.status(200).json({
            success: true,
            message: 'Statistics retrieved successfully',
            data: {
                overview: {
                    totalApplications,
                    averageCreditScore,
                    totalLoanAmount: `₹${(totalLoanAmount / 100000).toFixed(2)}L`
                },
                byDecision: {
                    approved: approvedCount,
                    rejected: rejectedCount,
                    conditional: conditionalCount,
                    pending: pendingCount
                },
                byRisk: {
                    low: lowRiskCount,
                    medium: mediumRiskCount,
                    high: highRiskCount
                },
                trends: {
                    applicationsByMonth
                }
            }
        });

    } catch (error) {
        return next(new Apperror(error.message || 'Failed to get statistics', 500));
    }
};

/**
 * ============================================
 * UPDATE APPLICATION STATUS
 * PUT /api/v1/admin/applications/:id/status
 * ============================================
 */
export const updateApplicationStatus = async (req, res, next) => {
    const { id } = req.params;
    const { status, notes } = req.body;

    const validStatuses = ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'COMPLETED', 'ARCHIVED'];

    if (!validStatuses.includes(status)) {
        return next(new Apperror('Invalid status', 400));
    }

    try {
        const application = await Application.findById(id);

        if (!application) {
            return next(new Apperror('Application not found', 404));
        }

        application.status = status;
        if (notes) application.notes = notes;
        application.reviewedBy = req.user.id;
        application.reviewedAt = Date.now();

        await application.save();

        res.status(200).json({
            success: true,
            message: 'Application status updated successfully',
            data: application
        });

    } catch (error) {
        return next(new Apperror(error.message || 'Failed to update status', 500));
    }
};

/**
 * ============================================
 * FAIRNESS ANALYSIS
 * GET /api/v1/admin/fairness-analysis
 * ============================================
 */
export const getFairnessAnalysis = async (req, res, next) => {
    try {
        const applications = await Application.find({ 
            creditScore: { $exists: true },
            decision: { $ne: 'PENDING' }
        });

        if (applications.length === 0) {
            return res.status(200).json({
                success: true,
                message: 'No applications available for analysis',
                data: null
            });
        }

        // Group by gender
        const byGender = {
            MALE: applications.filter(a => a.gender === 'MALE'),
            FEMALE: applications.filter(a => a.gender === 'FEMALE'),
            OTHER: applications.filter(a => a.gender === 'OTHER')
        };

        // Group by age
        const byAge = {
            young: applications.filter(a => a.age < 30),
            middle: applications.filter(a => a.age >= 30 && a.age < 50),
            senior: applications.filter(a => a.age >= 50)
        };

        // Calculate approval rates
        const calculateApprovalRate = (apps) => {
            if (apps.length === 0) return 0;
            const approved = apps.filter(a => a.decision === 'APPROVED').length;
            return parseFloat(((approved / apps.length) * 100).toFixed(2));
        };

        // Calculate average scores
        const calculateAvgScore = (apps) => {
            if (apps.length === 0) return 0;
            const sum = apps.reduce((acc, app) => acc + (app.creditScore || 0), 0);
            return Math.round(sum / apps.length);
        };

        const fairnessMetrics = {
            byGender: {
                male: {
                    count: byGender.MALE.length,
                    approvalRate: calculateApprovalRate(byGender.MALE),
                    avgScore: calculateAvgScore(byGender.MALE)
                },
                female: {
                    count: byGender.FEMALE.length,
                    approvalRate: calculateApprovalRate(byGender.FEMALE),
                    avgScore: calculateAvgScore(byGender.FEMALE)
                },
                other: {
                    count: byGender.OTHER.length,
                    approvalRate: calculateApprovalRate(byGender.OTHER),
                    avgScore: calculateAvgScore(byGender.OTHER)
                },
                disparityIndex: Math.abs(
                    calculateApprovalRate(byGender.MALE) - calculateApprovalRate(byGender.FEMALE)
                ).toFixed(2)
            },
            byAge: {
                young: {
                    count: byAge.young.length,
                    approvalRate: calculateApprovalRate(byAge.young),
                    avgScore: calculateAvgScore(byAge.young)
                },
                middle: {
                    count: byAge.middle.length,
                    approvalRate: calculateApprovalRate(byAge.middle),
                    avgScore: calculateAvgScore(byAge.middle)
                },
                senior: {
                    count: byAge.senior.length,
                    approvalRate: calculateApprovalRate(byAge.senior),
                    avgScore: calculateAvgScore(byAge.senior)
                }
            }
        };

        res.status(200).json({
            success: true,
            message: 'Fairness analysis completed',
            data: fairnessMetrics
        });

    } catch (error) {
        return next(new Apperror(error.message || 'Failed to analyze fairness', 500));
    }
};

/**
 * ============================================
 * GET ALL USERS (Admin)
 * GET /api/v1/admin/users
 * ============================================
 */
export const getAllUsers = async (req, res, next) => {
    const { page = 1, limit = 20, role } = req.query;

    try {
        const filter = {};
        if (role) filter.role = role;

        const users = await User.find(filter)
            .select('-password')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const count = await User.countDocuments(filter);

        res.status(200).json({
            success: true,
            message: 'Users retrieved successfully',
            data: users,
            pagination: {
                currentPage: parseInt(page),
                totalPages: Math.ceil(count / limit),
                totalUsers: count
            }
        });

    } catch (error) {
        return next(new Apperror(error.message || 'Failed to get users', 500));
    }
};

/**
 * ============================================
 * DELETE USER (Admin)
 * DELETE /api/v1/admin/users/:id
 * ============================================
 */
export const deleteUser = async (req, res, next) => {
    const { id } = req.params;

    try {
        const user = await User.findById(id);

        if (!user) {
            return next(new Apperror('User not found', 404));
        }

        // Prevent deleting admin users
        if (user.role === 'ADMIN') {
            return next(new Apperror('Cannot delete admin users', 403));
        }

        await User.findByIdAndDelete(id);

        // Also delete user's applications
        await Application.deleteMany({ userId: id });
        await CreditScore.deleteMany({ userId: id });

        res.status(200).json({
            success: true,
            message: 'User and associated data deleted successfully'
        });

    } catch (error) {
        return next(new Apperror(error.message || 'Failed to delete user', 500));
    }
};

export const updateUserRole=async(req,res,next)=>{
    const {id}=req.params;
    const {role}=req.body;
    if (!mongoose.Types.ObjectId.isValid(id)) {
            return next(new Apperror('Invalid user ID', 400));
        }
        if (!['USER', 'ADMIN'].includes(role)) {
            return next(new Apperror('Invalid role', 400));
        }
    const user=await User.findById(id);
    const oldRole=user?.role;

    const updatedUser=await User.findByIdAndUpdate(
            id,
            { role },
            { new: true, select: '-password' }
        );
        if (!updatedUser) {
            return next(new Apperror('User not found', 404));
        }
         res.status(200).json({
            success: true,
            message: 'User role updated successfully',
            data: updatedUser
        });
}
