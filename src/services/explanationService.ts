import OpenAI from 'openai';
import { FraudDetectionService } from "./fraudDetectionService";
import { config } from "../config/environment";

export class ExplanationService {
  private fraudDetectionService: FraudDetectionService;
  private openai: OpenAI | null = null;

  constructor() {
    this.fraudDetectionService = new FraudDetectionService();
    
    // Initialize OpenAI client if API key is available
    if (config.openaiApiKey) {
      this.openai = new OpenAI({
        apiKey: config.openaiApiKey,
      });
    }
  }

  /**
   * Generate human-readable explanation for payment decision using LLM
   * @param riskScore - Calculated fraud risk score
   * @param amount - Payment amount in cents
   * @param email - Email address
   * @param domain - Domain name
   * @param provider - Payment provider used
   * @param status - Payment status
   * @returns Human-readable explanation
   */
  public async generateExplanation(
    riskScore: number,
    amount: number,
    email: string,
    domain: string,
    provider: string,
    status: string
  ): Promise<string> {
    const riskLevel = this.fraudDetectionService.getRiskLevel(riskScore);
    const amountInDollars = (amount / 100).toFixed(2);

    // Try to generate explanation using LLM first
    if (this.openai) {
      try {
        const llmExplanation = await this.generateLLMExplanation(
          riskScore,
          amountInDollars,
          email,
          domain,
          provider,
          status,
          riskLevel
        );
        return llmExplanation;
      } catch (error) {
        console.warn('LLM explanation generation failed, falling back to hardcoded explanation:', error);
      }
    }

    // Fallback to hardcoded explanations
    return this.generateFallbackExplanation(
      riskScore,
      amountInDollars,
      email,
      domain,
      provider,
      status,
      riskLevel
    );
  }

  /**
   * Generate explanation using OpenAI LLM
   */
  private async generateLLMExplanation(
    riskScore: number,
    amountInDollars: string,
    email: string,
    domain: string,
    provider: string,
    status: string,
    riskLevel: string
  ): Promise<string> {
    if (!this.openai) {
      throw new Error('OpenAI client not initialized');
    }

    const prompt = this.buildLLMPrompt(
      riskScore,
      amountInDollars,
      email,
      domain,
      provider,
      status,
      riskLevel
    );

    const completion = await this.openai.chat.completions.create({
      model: config.openaiModel,
      messages: [
        {
          role: "system",
          content: "You are a payment security expert. Generate concise, professional explanations for payment decisions. Keep responses under 150 words and focus on being helpful and informative."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      max_tokens: 200,
      temperature: 0.3,
    });

    return completion.choices[0]?.message?.content || this.generateFallbackExplanation(
      riskScore,
      amountInDollars,
      email,
      domain,
      provider,
      status,
      riskLevel
    );
  }

  /**
   * Build prompt for LLM
   */
  private buildLLMPrompt(
    riskScore: number,
    amountInDollars: string,
    email: string,
    domain: string,
    provider: string,
    status: string,
    riskLevel: string
  ): string {
    const riskPercentage = (riskScore * 100).toFixed(1);
    const providerText = provider === "stripe" ? "Stripe" : provider === "paypal" ? "PayPal" : "payment system";

    let basePrompt = `Payment Details:
- Amount: $${amountInDollars}
- Email: ${email}
- Domain: ${domain}
- Risk Score: ${riskPercentage}% (${riskLevel} risk)
- Provider: ${providerText}
- Status: ${status}

`;

    if (status === "blocked") {
      basePrompt += `This payment was BLOCKED due to fraud risk. Explain why it was blocked in a professional, helpful manner. Mention the risk factors and reassure the user about security measures.`;
    } else if (status === "success") {
      basePrompt += `This payment was PROCESSED SUCCESSFULLY. Explain the transaction was completed and mention the risk level and provider used. Be reassuring about the security.`;
    } else {
      basePrompt += `This payment FAILED during processing. Explain that there was a technical issue and suggest next steps.`;
    }

    return basePrompt;
  }

  /**
   * Generate fallback explanation when LLM is not available
   */
  private generateFallbackExplanation(
    riskScore: number,
    amountInDollars: string,
    email: string,
    domain: string,
    provider: string,
    status: string,
    riskLevel: string
  ): string {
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
   * Generate explanation for blocked payments (fallback)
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
   * Generate explanation for successful payments (fallback)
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
   * Generate explanation for failed payments (fallback)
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
