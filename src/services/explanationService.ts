import { FraudDetectionService } from "./fraudDetectionService";

export class ExplanationService {
  private fraudDetectionService: FraudDetectionService;

  constructor() {
    this.fraudDetectionService = new FraudDetectionService();
  }

  /**
   * Generate human-readable explanation for payment decision
   * @param riskScore - Calculated fraud risk score
   * @param amount - Payment amount in cents
   * @param email - Email address
   * @param domain - Domain name
   * @param provider - Payment provider used
   * @param status - Payment status
   * @returns Human-readable explanation
   */
  public generateExplanation(
    riskScore: number,
    amount: number,
    email: string,
    domain: string,
    provider: string,
    status: string
  ): string {
    const riskLevel = this.fraudDetectionService.getRiskLevel(riskScore);
    const amountInDollars = (amount / 100).toFixed(2);

    if (status === "blocked") {
      return this.generateBlockedExplanation(
        riskScore,
        amountInDollars,
        email,
        domain,
        riskLevel
      );
    }

    if (status === "success") {
      return this.generateSuccessExplanation(
        riskScore,
        amountInDollars,
        provider,
        riskLevel
      );
    }

    return this.generateFailedExplanation(
      riskScore,
      amountInDollars,
      provider,
      riskLevel
    );
  }

  /**
   * Generate explanation for blocked payments
   */
  private generateBlockedExplanation(
    riskScore: number,
    amountInDollars: string,
    email: string,
    domain: string,
    riskLevel: string
  ): string {
    const reasons: string[] = [];

    // Check for large amount
    if (parseFloat(amountInDollars) > 100) {
      reasons.push(`large payment amount of $${amountInDollars}`);
    }

    // Check for suspicious domain
    const suspiciousDomains = [
      ".ru",
      ".cn",
      ".test",
      "test.com",
      "example.com",
    ];
    const isSuspiciousDomain = suspiciousDomains.some((d) =>
      domain.toLowerCase().includes(d)
    );
    if (isSuspiciousDomain) {
      reasons.push(`suspicious domain: ${domain}`);
    }

    // Check for suspicious email
    const suspiciousEmails = ["test@", "admin@", "fake@", "spam@"];
    const isSuspiciousEmail = suspiciousEmails.some((e) =>
      email.toLowerCase().includes(e)
    );
    if (isSuspiciousEmail) {
      reasons.push(`suspicious email pattern`);
    }

    const reasonText =
      reasons.length > 0 ? ` due to ${reasons.join(", ")}` : "";

    return `Payment blocked${reasonText}. Risk score: ${(
      riskScore * 100
    ).toFixed(
      1
    )}% (${riskLevel} risk). This transaction was flagged by our fraud detection system and has been automatically blocked for your security.`;
  }

  /**
   * Generate explanation for successful payments
   */
  private generateSuccessExplanation(
    riskScore: number,
    amountInDollars: string,
    provider: string,
    riskLevel: string
  ): string {
    const providerText = provider === "stripe" ? "Stripe" : "PayPal";

    if (riskLevel === "LOW") {
      return `Payment of $${amountInDollars} processed successfully through ${providerText}. Risk score: ${(
        riskScore * 100
      ).toFixed(
        1
      )}% (${riskLevel} risk). This transaction was routed to ${providerText} due to low fraud risk indicators.`;
    } else {
      return `Payment of $${amountInDollars} processed successfully through ${providerText}. Risk score: ${(
        riskScore * 100
      ).toFixed(
        1
      )}% (${riskLevel} risk). This transaction was routed to ${providerText} for enhanced security processing.`;
    }
  }

  /**
   * Generate explanation for failed payments
   */
  private generateFailedExplanation(
    riskScore: number,
    amountInDollars: string,
    provider: string,
    riskLevel: string
  ): string {
    const providerText = provider === "stripe" ? "Stripe" : "PayPal";

    return `Payment of $${amountInDollars} failed during processing through ${providerText}. Risk score: ${(
      riskScore * 100
    ).toFixed(
      1
    )}% (${riskLevel} risk). The payment provider encountered an error while processing this transaction. Please try again or contact support.`;
  }
}
