// utils/creditScoringEngine.js

/**
 * ============================================
 * CREDIT SCORING ENGINE
 * Pure JavaScript-based credit scoring algorithm
 * No ML required - uses weighted business rules
 * ============================================
 */

class CreditScoringEngine {
    constructor() {
        // Base score range: 300-850 (industry standard)
        this.BASE_SCORE = 300;
        this.MAX_SCORE = 850;
        
        // Scoring weights (total = 100%)
        this.WEIGHTS = {
            INCOME: 0.25,           // 25%
            DEBT_TO_INCOME: 0.25,   // 25%
            CREDIT_HISTORY: 0.20,   // 20%
            EMPLOYMENT: 0.15,       // 15%
            LOAN_FACTORS: 0.10,     // 10%
            COLLATERAL: 0.05        // 5%
        };
    }

    /**
     * Main scoring function
     * @param {Object} application - Application data
     * @returns {Object} - Score result with explanation
     */
    calculateCreditScore(application) {
        let score = this.BASE_SCORE;
        const factors = [];

        // Factor 1: Income Level (25%)
        const incomeScore = this._scoreIncome(application.annualIncome);
        score += incomeScore.points;
        factors.push({
            factor: "Income Level",
            impact: `+${incomeScore.points}`,
            description: incomeScore.description,
            weight: this.WEIGHTS.INCOME * 100
        });

        // Factor 2: Debt-to-Income Ratio (25%)
        const dtiScore = this._scoreDebtToIncome(
            application.monthlyDebt,
            application.annualIncome
        );
        score += dtiScore.points;
        factors.push({
            factor: "Debt-to-Income Ratio",
            impact: `+${dtiScore.points}`,
            description: dtiScore.description,
            weight: this.WEIGHTS.DEBT_TO_INCOME * 100
        });

        // Factor 3: Credit History (20%)
        const creditHistoryScore = this._scoreCreditHistory(
            application.creditHistoryYears,
            application.hasDefaultHistory,
            application.existingLoans
        );
        score += creditHistoryScore.points;
        factors.push({
            factor: "Credit History",
            impact: `+${creditHistoryScore.points}`,
            description: creditHistoryScore.description,
            weight: this.WEIGHTS.CREDIT_HISTORY * 100
        });

        // Factor 4: Employment Stability (15%)
        const employmentScore = this._scoreEmployment(
            application.employmentStatus,
            application.employmentYears
        );
        score += employmentScore.points;
        factors.push({
            factor: "Employment Stability",
            impact: `+${employmentScore.points}`,
            description: employmentScore.description,
            weight: this.WEIGHTS.EMPLOYMENT * 100
        });

        // Factor 5: Loan Factors (10%)
        const loanScore = this._scoreLoanFactors(
            application.loanAmount,
            application.annualIncome,
            application.loanPurpose
        );
        score += loanScore.points;
        factors.push({
            factor: "Loan Characteristics",
            impact: `+${loanScore.points}`,
            description: loanScore.description,
            weight: this.WEIGHTS.LOAN_FACTORS * 100
        });

        // Factor 6: Collateral & Assets (5%)
        const collateralScore = this._scoreCollateral(
            application.hasCollateral,
            application.collateralValue,
            application.loanAmount,
            application.homeOwnership
        );
        score += collateralScore.points;
        factors.push({
            factor: "Collateral & Assets",
            impact: `+${collateralScore.points}`,
            description: collateralScore.description,
            weight: this.WEIGHTS.COLLATERAL * 100
        });

        // Cap score at maximum
        score = Math.min(score, this.MAX_SCORE);
        score = Math.round(score);

        // Determine decision and risk level
        const { decision, riskLevel, recommendation } = this._makeDecision(score);

        // Calculate default probability
        const defaultProbability = this._calculateDefaultProbability(score);

        // Generate explanation
        const explanation = this._generateExplanation(factors, decision);

        return {
            creditScore: score,
            decision,
            riskLevel,
            recommendation,
            defaultProbability,
            scoringFactors: factors,
            explanation
        };
    }

    // ============================================
    // SCORING SUBFUNCTIONS
    // ============================================

    _scoreIncome(annualIncome) {
        const maxPoints = Math.round((this.MAX_SCORE - this.BASE_SCORE) * this.WEIGHTS.INCOME);
        
        if (annualIncome >= 1000000) {
            return {
                points: maxPoints,
                description: `Excellent income (₹${(annualIncome / 100000).toFixed(1)}L annually)`
            };
        } else if (annualIncome >= 600000) {
            return {
                points: Math.round(maxPoints * 0.8),
                description: `Very good income (₹${(annualIncome / 100000).toFixed(1)}L annually)`
            };
        } else if (annualIncome >= 400000) {
            return {
                points: Math.round(maxPoints * 0.6),
                description: `Good income (₹${(annualIncome / 100000).toFixed(1)}L annually)`
            };
        } else if (annualIncome >= 250000) {
            return {
                points: Math.round(maxPoints * 0.4),
                description: `Moderate income (₹${(annualIncome / 100000).toFixed(1)}L annually)`
            };
        } else {
            return {
                points: Math.round(maxPoints * 0.2),
                description: `Lower income (₹${(annualIncome / 100000).toFixed(1)}L annually)`
            };
        }
    }

    _scoreDebtToIncome(monthlyDebt, annualIncome) {
        const maxPoints = Math.round((this.MAX_SCORE - this.BASE_SCORE) * this.WEIGHTS.DEBT_TO_INCOME);
        
        if (annualIncome === 0) {
            return {
                points: 0,
                description: "No income reported"
            };
        }

        const dtiRatio = (monthlyDebt * 12) / annualIncome;
        const dtiPercentage = (dtiRatio * 100).toFixed(1);

        if (dtiRatio < 0.2) {
            return {
                points: maxPoints,
                description: `Excellent DTI (${dtiPercentage}%) - Low debt burden`
            };
        } else if (dtiRatio < 0.3) {
            return {
                points: Math.round(maxPoints * 0.8),
                description: `Very good DTI (${dtiPercentage}%)`
            };
        } else if (dtiRatio < 0.4) {
            return {
                points: Math.round(maxPoints * 0.6),
                description: `Moderate DTI (${dtiPercentage}%)`
            };
        } else if (dtiRatio < 0.5) {
            return {
                points: Math.round(maxPoints * 0.3),
                description: `High DTI (${dtiPercentage}%) - Significant debt burden`
            };
        } else {
            return {
                points: Math.round(maxPoints * 0.1),
                description: `Very high DTI (${dtiPercentage}%) - Excessive debt`
            };
        }
    }

    _scoreCreditHistory(years, hasDefault, existingLoans) {
        const maxPoints = Math.round((this.MAX_SCORE - this.BASE_SCORE) * this.WEIGHTS.CREDIT_HISTORY);
        let points = 0;
        let description = "";

        // Years of credit history
        if (years >= 10) {
            points = maxPoints;
            description = `Excellent credit history (${years} years)`;
        } else if (years >= 5) {
            points = Math.round(maxPoints * 0.7);
            description = `Good credit history (${years} years)`;
        } else if (years >= 2) {
            points = Math.round(maxPoints * 0.5);
            description = `Moderate credit history (${years} years)`;
        } else {
            points = Math.round(maxPoints * 0.3);
            description = `Limited credit history (${years} years)`;
        }

        // Penalty for default history
        if (hasDefault) {
            points = Math.round(points * 0.5); // 50% penalty
            description += " - Previous default recorded";
        }

        // Penalty for too many existing loans
        if (existingLoans > 5) {
            points = Math.round(points * 0.7); // 30% penalty
            description += ` - High number of existing loans (${existingLoans})`;
        } else if (existingLoans > 0) {
            description += ` - ${existingLoans} existing loan(s)`;
        }

        return { points, description };
    }

    _scoreEmployment(status, years) {
        const maxPoints = Math.round((this.MAX_SCORE - this.BASE_SCORE) * this.WEIGHTS.EMPLOYMENT);

        let points = 0;
        let description = "";

        switch (status) {
            case "FULL_TIME":
                if (years >= 5) {
                    points = maxPoints;
                    description = `Stable full-time employment (${years} years)`;
                } else if (years >= 2) {
                    points = Math.round(maxPoints * 0.8);
                    description = `Full-time employment (${years} years)`;
                } else {
                    points = Math.round(maxPoints * 0.6);
                    description = `Recent full-time employment (${years} years)`;
                }
                break;

            case "SELF_EMPLOYED":
                if (years >= 3) {
                    points = Math.round(maxPoints * 0.7);
                    description = `Established self-employment (${years} years)`;
                } else {
                    points = Math.round(maxPoints * 0.4);
                    description = `Recent self-employment (${years} years)`;
                }
                break;

            case "PART_TIME":
                points = Math.round(maxPoints * 0.4);
                description = `Part-time employment (${years} years)`;
                break;

            case "RETIRED":
                points = Math.round(maxPoints * 0.5);
                description = "Retired with pension income";
                break;

            case "UNEMPLOYED":
                points = 0;
                description = "Currently unemployed";
                break;

            default:
                points = Math.round(maxPoints * 0.2);
                description = "Employment status unclear";
        }

        return { points, description };
    }

    _scoreLoanFactors(loanAmount, annualIncome, loanPurpose) {
        const maxPoints = Math.round((this.MAX_SCORE - this.BASE_SCORE) * this.WEIGHTS.LOAN_FACTORS);
        
        if (annualIncome === 0) {
            return {
                points: 0,
                description: "Cannot assess loan factors without income"
            };
        }

        const loanToIncomeRatio = loanAmount / annualIncome;
        let points = 0;
        let description = "";

        // Score based on loan-to-income ratio
        if (loanToIncomeRatio < 1) {
            points = maxPoints;
            description = `Conservative loan request (${(loanToIncomeRatio * 100).toFixed(0)}% of annual income)`;
        } else if (loanToIncomeRatio < 2) {
            points = Math.round(maxPoints * 0.7);
            description = `Reasonable loan request (${(loanToIncomeRatio * 100).toFixed(0)}% of annual income)`;
        } else if (loanToIncomeRatio < 3) {
            points = Math.round(maxPoints * 0.4);
            description = `Large loan request (${(loanToIncomeRatio * 100).toFixed(0)}% of annual income)`;
        } else {
            points = Math.round(maxPoints * 0.1);
            description = `Very large loan request (${(loanToIncomeRatio * 100).toFixed(0)}% of annual income)`;
        }

        // Adjust based on loan purpose
        const purposeAdjustment = {
            "HOME": 1.0,        // No change (good purpose)
            "EDUCATION": 1.0,   // No change
            "CAR": 0.9,         // Slight reduction
            "BUSINESS": 0.8,    // Riskier
            "MEDICAL": 1.0,     // Essential
            "PERSONAL": 0.7,    // Riskier
            "OTHER": 0.6        // Unclear purpose
        };

        points = Math.round(points * (purposeAdjustment[loanPurpose] || 0.5));
        description += ` for ${loanPurpose.toLowerCase()} purpose`;

        return { points, description };
    }

    _scoreCollateral(hasCollateral, collateralValue, loanAmount, homeOwnership) {
        const maxPoints = Math.round((this.MAX_SCORE - this.BASE_SCORE) * this.WEIGHTS.COLLATERAL);
        let points = 0;
        let description = "";

        if (hasCollateral && collateralValue > 0) {
            const collateralRatio = collateralValue / loanAmount;
            
            if (collateralRatio >= 1.5) {
                points = maxPoints;
                description = `Excellent collateral (${(collateralRatio * 100).toFixed(0)}% of loan amount)`;
            } else if (collateralRatio >= 1.0) {
                points = Math.round(maxPoints * 0.8);
                description = `Good collateral (${(collateralRatio * 100).toFixed(0)}% of loan amount)`;
            } else {
                points = Math.round(maxPoints * 0.5);
                description = `Partial collateral (${(collateralRatio * 100).toFixed(0)}% of loan amount)`;
            }
        } else {
            // No collateral, check home ownership
            if (homeOwnership === "OWN") {
                points = Math.round(maxPoints * 0.6);
                description = "Owns home (asset stability)";
            } else if (homeOwnership === "MORTGAGE") {
                points = Math.round(maxPoints * 0.4);
                description = "Home under mortgage";
            } else {
                points = Math.round(maxPoints * 0.2);
                description = "No collateral provided";
            }
        }

        return { points, description };
    }

    // ============================================
    // DECISION MAKING
    // ============================================

    _makeDecision(score) {
        let decision, riskLevel, recommendation;

        if (score >= 720) {
            decision = "APPROVED";
            riskLevel = "LOW";
            recommendation = "Approve with standard interest rate. Applicant shows excellent creditworthiness.";
        } else if (score >= 650) {
            decision = "APPROVED";
            riskLevel = "LOW";
            recommendation = "Approve with standard interest rate. Applicant is creditworthy.";
        } else if (score >= 580) {
            decision = "CONDITIONAL";
            riskLevel = "MEDIUM";
            recommendation = "Approve with slightly higher interest rate or require co-signer/additional collateral.";
        } else if (score >= 500) {
            decision = "CONDITIONAL";
            riskLevel = "MEDIUM";
            recommendation = "Approve only with substantial collateral and higher interest rate. Monitor closely.";
        } else if (score >= 400) {
            decision = "REJECTED";
            riskLevel = "HIGH";
            recommendation = "Reject application. Consider after improving credit profile or with co-signer.";
        } else {
            decision = "REJECTED";
            riskLevel = "HIGH";
            recommendation = "Reject application. Significant credit risk. Recommend credit counseling.";
        }

        return { decision, riskLevel, recommendation };
    }

    _calculateDefaultProbability(score) {
        // Simple inverse relationship
        // Score 850 → ~3% default risk
        // Score 300 → ~95% default risk
        const probability = ((this.MAX_SCORE - score) / (this.MAX_SCORE - this.BASE_SCORE)) * 92 + 3;
        return Math.round(probability * 10) / 10; // Round to 1 decimal
    }

    _generateExplanation(factors, decision) {
        const positive = factors.filter(f => parseInt(f.impact) >= 80);
        const negative = factors.filter(f => parseInt(f.impact) <= 40);
        
        let explanation = `This credit application has been ${decision}.\n\n`;
        
        explanation += "=== SCORING BREAKDOWN ===\n\n";
        
        if (positive.length > 0) {
            explanation += "✅ POSITIVE FACTORS:\n";
            positive.forEach(f => {
                explanation += `• ${f.factor} (${f.weight}% weight): ${f.description}\n`;
            });
            explanation += "\n";
        }
        
        if (negative.length > 0) {
            explanation += "⚠️ AREAS OF CONCERN:\n";
            negative.forEach(f => {
                explanation += `• ${f.factor} (${f.weight}% weight): ${f.description}\n`;
            });
            explanation += "\n";
        }
        
        explanation += "=== ALL FACTORS ===\n";
        factors.forEach(f => {
            explanation += `• ${f.factor}: ${f.impact} points (${f.weight}% weight)\n`;
        });
        
        return explanation;
    }
}

// Export singleton instance
const creditScoringEngine = new CreditScoringEngine();
export default creditScoringEngine;
