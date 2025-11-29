import { Schema,model } from "mongoose";

const applicationSchema=new Schema({
    //user preference
    userId:{
        type:Schema.Types.ObjectId,
        ref:'User',
        required:true
    },

    //application personal info
    applicantName:{
        type:String,
        required:[true,'Application name is required'],
        trim:true,
        minlength: [3, "Name must be at least 3 characters"],
        maxlength: [100, "Name must be less than 100 characters"]
    },
    age: {
        type: Number,
        required: [true, "Age is required"],
        min: [18, "Applicant must be at least 18 years old"],
        max: [100, "Invalid age"]
    },
    gender: {
        type: String,
        enum: {
            values: ["MALE", "FEMALE", "OTHER"],
            message: "Gender must be MALE, FEMALE, or OTHER"
        },
        required: true
    },
    maritalStatus: {
        type: String,
        enum: ["SINGLE", "MARRIED", "DIVORCED", "WIDOWED"],
        default: "SINGLE"
    },
    // FINANCIAL INFORMATION
annualIncome: {
        type: Number,
        required: [true, "Annual income is required"],
        min: [0, "Income cannot be negative"]
    },
    monthlyDebt: {
        type: Number,
        required: [true, "Monthly debt is required"],
        min: [0, "Debt cannot be negative"],
        default: 0
    },
    employmentStatus: {
        type: String,
        enum: {
            values: ["FULL_TIME", "PART_TIME", "SELF_EMPLOYED", "UNEMPLOYED", "RETIRED"],
            message: "Invalid employment status"
        },
        required: true
    },
    employmentYears: {
        type: Number,
        min: [0, "Employment years cannot be negative"],
        max: [50, "Invalid employment years"],
        default: 0
    },

    // CREDIT INFORMATION
    creditHistoryYears: {
        type: Number,
        required: [true, "Credit history is required"],
        min: [0, "Credit history cannot be negative"],
        max: [50, "Invalid credit history"]
    },
    
    existingLoans: {
        type: Number,
        min: [0, "Cannot have negative loans"],
        max: [20, "Too many existing loans"],
        default: 0
    },
    
    hasDefaultHistory: {
        type: Boolean,
        default: false
    },// LOAN DETAILS
    // ============================================
    loanAmount: {
        type: Number,
        required: [true, "Loan amount is required"],
        min: [1000, "Minimum loan amount is ₹1,000"],
        max: [10000000, "Maximum loan amount is ₹1,00,00,000"]
    },
    
    loanPurpose: {
        type: String,
        enum: ["HOME", "CAR", "EDUCATION", "BUSINESS", "PERSONAL", "MEDICAL", "OTHER"],
        required: true
    },
    
    loanTenure: {
        type: Number, // in months
        required: true,
        min: [6, "Minimum tenure is 6 months"],
        max: [360, "Maximum tenure is 30 years"]
    },

    // ============================================
    // ASSETS & LIABILITIES
    // ============================================
    hasCollateral: {
        type: Boolean,
        default: false
    },
    
    collateralValue: {
        type: Number,
        min: [0, "Collateral value cannot be negative"],
        default: 0
    },
    
    homeOwnership: {
        type: String,
        enum: ["RENT", "OWN", "MORTGAGE", "OTHER"],
        default: "RENT"
    },

    // ============================================
    // CREDIT SCORE RESULTS (Calculated)
    // ============================================
    creditScore: {
        type: Number,
        min: 300,
        max: 850
    },
    
    decision: {
        type: String,
        enum: ["APPROVED", "CONDITIONAL", "REJECTED", "PENDING"],
        default: "PENDING"
    },
    
    riskLevel: {
        type: String,
        enum: ["LOW", "MEDIUM", "HIGH"],
        default: null
    },
    
    defaultProbability: {
        type: Number, // percentage (0-100)
        min: 0,
        max: 100
    },
    
    recommendation: {
        type: String,
        default: ""
    },

    // ============================================
    // SCORING FACTORS (Explanation)
    // ============================================
    scoringFactors: [{
        factor: String,
        impact: String,
        description: String,
        weight: Number
    }],
    
    explanation: {
        type: String,
        default: ""
    },

    // ============================================
    // STATUS & METADATA
    // ============================================
    status: {
        type: String,
        enum: ["DRAFT", "SUBMITTED", "UNDER_REVIEW", "COMPLETED", "ARCHIVED"],
        default: "SUBMITTED"
    },
    
    reviewedBy: {
        type: Schema.Types.ObjectId,
        ref: "User"
    },
    
    reviewedAt: {
        type: Date
    },
    
    notes: {
        type: String,
        maxlength: [500, "Notes must be less than 500 characters"],
        default: ""
    }

}, {
    timestamps: true
});

// ============================================
// INDEXES
// ============================================
applicationSchema.index({ userId: 1 });
applicationSchema.index({ decision: 1 });
applicationSchema.index({ creditScore: 1 });
applicationSchema.index({ status: 1 });
applicationSchema.index({ createdAt: -1 });
applicationSchema.index({ gender: 1 });
applicationSchema.index({ age: 1 });

// ============================================
// VIRTUALS
// ============================================
// Calculate Debt-to-Income Ratio
applicationSchema.virtual('debtToIncomeRatio').get(function() {
    if (this.annualIncome === 0) return 0;
    return ((this.monthlyDebt * 12) / this.annualIncome * 100).toFixed(2);
});

// Calculate Loan-to-Income Ratio
applicationSchema.virtual('loanToIncomeRatio').get(function() {
    if (this.annualIncome === 0) return 0;
    return (this.loanAmount / this.annualIncome * 100).toFixed(2);
});

// Ensure virtuals are included in JSON
applicationSchema.set('toJSON', { virtuals: true });
applicationSchema.set('toObject', { virtuals: true });

const Application = model("Application", applicationSchema);

export default Application;