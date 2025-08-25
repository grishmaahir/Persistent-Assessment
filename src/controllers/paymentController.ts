import { Request, Response } from "express";
import { PaymentRequest, PaymentResponse } from "../types";
import { PaymentService } from "../services/paymentService";
import { FraudDetectionService } from "../services/fraudDetectionService";
import { ExplanationService } from "../services/explanationService";
import { TransactionModel } from "../models/transactionModel";

export class PaymentController {
  private paymentService: PaymentService;
  private fraudDetectionService: FraudDetectionService;
  private explanationService: ExplanationService;
  private transactionModel: TransactionModel;

  constructor() {
    this.paymentService = new PaymentService();
    this.fraudDetectionService = new FraudDetectionService();
    this.explanationService = new ExplanationService();
    this.transactionModel = TransactionModel.getInstance();
  }

  /**
   * Handle payment charge request
   * @param req - Express request object
   * @param res - Express response object
   */
  public async charge(req: Request, res: Response): Promise<void> {
    try {
      const { amount, currency, email, domain }: PaymentRequest = req.body;

      // Calculate fraud risk score
      const riskScore = this.fraudDetectionService.calculateFraudScore(
        amount,
        domain,
        email
      );

      // Process payment based on risk score
      const paymentResult = await this.paymentService.processPayment(
        amount,
        currency,
        domain,
        email
      );

      // Generate explanation for the decision
      const explanation = this.explanationService.generateExplanation(
        riskScore,
        amount,
        email,
        domain,
        paymentResult.provider,
        paymentResult.status
      );

      // Store transaction
      const transaction = this.transactionModel.createTransaction({
        provider: paymentResult.provider,
        status: paymentResult.status,
        riskScore,
        explanation,
        timestamp: new Date(),
        amount,
        currency,
        email,
        domain,
      });

      // Prepare response
      const response: PaymentResponse = {
        success: paymentResult.status === "success",
        transactionId: transaction.id,
        provider: paymentResult.provider,
        riskScore,
        explanation,
        message: this.getResponseMessage(paymentResult.status, riskScore),
      };

      // Set appropriate status code
      const statusCode =
        paymentResult.status === "blocked"
          ? 403
          : paymentResult.status === "success"
          ? 200
          : 400;

      res.status(statusCode).json(response);
    } catch (error) {
      console.error("Payment processing error:", error);
      res.status(500).json({
        success: false,
        message: "Internal server error during payment processing",
        error:
          process.env.NODE_ENV === "development"
            ? (error as Error).message
            : undefined,
      });
    }
  }

  /**
   * Get all transactions
   * @param req - Express request object
   * @param res - Express response object
   */
  public getTransactions(req: Request, res: Response): void {
    try {
      const transactions = this.transactionModel.getAllTransactions();

      res.status(200).json({
        success: true,
        data: transactions,
        count: transactions.length,
      });
    } catch (error) {
      console.error("Error fetching transactions:", error);
      res.status(500).json({
        success: false,
        message: "Internal server error while fetching transactions",
      });
    }
  }

  /**
   * Get transaction statistics
   * @param req - Express request object
   * @param res - Express response object
   */
  public getTransactionStats(req: Request, res: Response): void {
    try {
      const stats = this.transactionModel.getTransactionStats();

      res.status(200).json({
        success: true,
        data: stats,
      });
    } catch (error) {
      console.error("Error fetching transaction stats:", error);
      res.status(500).json({
        success: false,
        message: "Internal server error while fetching transaction statistics",
      });
    }
  }

  /**
   * Get response message based on payment status and risk score
   * @param status - Payment status
   * @param riskScore - Fraud risk score
   * @returns Response message
   */
  private getResponseMessage(status: string, riskScore: number): string {
    switch (status) {
      case "success":
        return "Payment processed successfully";
      case "failed":
        return "Payment processing failed";
      case "blocked":
        return `Payment blocked due to high fraud risk (${(
          riskScore * 100
        ).toFixed(1)}%)`;
      default:
        return "Payment status unknown";
    }
  }
}
