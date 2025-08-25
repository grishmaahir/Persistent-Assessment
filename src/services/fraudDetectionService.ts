import { fraudConfig } from "../config/fraudRules";

export class FraudDetectionService {
  /**
   * Calculate fraud risk score between 0 and 1
   * @param amount - Payment amount in cents
   * @param domain - Domain name
   * @param email - Email address
   * @returns Risk score between 0 and 1
   */
  public calculateFraudScore(
    amount: number,
    domain: string,
    email: string
  ): number {
    let totalScore = 0;
    let totalWeight = 0;

    for (const rule of fraudConfig.rules) {
      let ruleScore = 0;

      switch (rule.name) {
        case "largeAmount":
          if (rule.threshold && amount > rule.threshold) {
            // Normalize amount risk: higher amounts get higher scores
            const normalizedAmount = Math.min(
              (amount - rule.threshold) / rule.threshold,
              1
            );
            ruleScore = normalizedAmount;
          }
          break;

        case "suspiciousDomain":
          const lowerDomain = domain.toLowerCase();
          if (rule.suspiciousValues) {
            for (const suspiciousValue of rule.suspiciousValues) {
              if (lowerDomain.includes(suspiciousValue.toLowerCase())) {
                ruleScore = 1; // Full risk for suspicious domains
                break;
              }
            }
          }
          break;

        case "suspiciousEmail":
          const lowerEmail = email.toLowerCase();
          if (rule.suspiciousValues) {
            for (const suspiciousValue of rule.suspiciousValues) {
              if (lowerEmail.includes(suspiciousValue.toLowerCase())) {
                ruleScore = 1; // Full risk for suspicious emails
                break;
              }
            }
          }
          break;
      }

      totalScore += ruleScore * rule.weight;
      totalWeight += rule.weight;
    }

    // Normalize to 0-1 range
    return totalWeight > 0 ? Math.min(totalScore / totalWeight, 1) : 0;
  }

  /**
   * Check if payment should be blocked based on risk score
   * @param riskScore - Calculated fraud risk score
   * @returns true if payment should be blocked
   */
  public shouldBlockPayment(riskScore: number): boolean {
    return riskScore >= fraudConfig.highRiskThreshold;
  }

  /**
   * Get risk level description
   * @param riskScore - Calculated fraud risk score
   * @returns Risk level string
   */
  public getRiskLevel(riskScore: number): string {
    if (riskScore >= fraudConfig.highRiskThreshold) {
      return "HIGH";
    } else if (riskScore >= fraudConfig.mediumRiskThreshold) {
      return "MEDIUM";
    }
    return "LOW";
  }
}
