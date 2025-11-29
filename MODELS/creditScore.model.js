// models/creditScore.model.js

import { Schema, model } from "mongoose";

const creditScoreSchema = new Schema({
    applicationId: {
        type: Schema.Types.ObjectId,
        ref: "Application",
        required: true
    },
    
    userId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    
    score: {
        type: Number,
        required: true,
        min: 300,
        max: 850
    },
    
    decision: {
        type: String,
        enum: ["APPROVED", "CONDITIONAL", "REJECTED"],
        required: true
    },
    
    factors: [{
        name: String,
        value: Number,
        weight: Number,
        impact: String
    }],
    
    calculatedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Indexes
creditScoreSchema.index({ userId: 1, calculatedAt: -1 });
creditScoreSchema.index({ applicationId: 1 });

const CreditScore = model("CreditScore", creditScoreSchema);

export default CreditScore;
