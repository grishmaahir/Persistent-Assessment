import { Request, Response, NextFunction } from "express";
import { PaymentRequest } from "../types";

export class ValidationMiddleware {
  /**
   * Validate payment request payload
   */
  public static validatePaymentRequest(
    req: Request,
    res: Response,
    next: NextFunction
  ): void {
    const { amount, currency, email, domain } = req.body;

    const errors: string[] = [];

    // Validate amount
    if (!amount || typeof amount !== "number" || amount <= 0) {
      errors.push("Amount must be a positive number greater than 0");
    }

    // Validate currency
    if (!currency || typeof currency !== "string" || currency.length !== 3) {
      errors.push(
        "Currency must be a 3-letter currency code (e.g., USD, EUR, GBP)"
      );
    } else if (!/^[A-Z]{3}$/.test(currency)) {
      errors.push("Currency must be a 3-letter uppercase currency code");
    }

    // Validate email
    if (!email || typeof email !== "string") {
      errors.push("Email is required and must be a string");
    } else if (!ValidationMiddleware.isValidEmail(email)) {
      errors.push("Email must be a valid email address");
    }

    // Validate domain
    if (!domain || typeof domain !== "string") {
      errors.push("Domain is required and must be a string");
    } else if (!ValidationMiddleware.isValidDomain(domain)) {
      errors.push("Domain must be a valid domain name");
    }

    if (errors.length > 0) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors,
      });
      return;
    }

    next();
  }

  /**
   * Validate email format
   * @param email - Email to validate
   * @returns true if email is valid
   */
  private static isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Validate domain format
   * @param domain - Domain to validate
   * @returns true if domain is valid
   */
  private static isValidDomain(domain: string): boolean {
    // Basic domain validation - allows subdomains and common TLDs
    const domainRegex =
      /^[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?)*$/;
    return (
      domainRegex.test(domain) && domain.length > 0 && domain.length <= 253
    );
  }

  /**
   * Validate request body exists
   */
  public static validateRequestBody(
    req: Request,
    res: Response,
    next: NextFunction
  ): void {
    if (!req.body || Object.keys(req.body).length === 0) {
      res.status(400).json({
        success: false,
        message: "Request body is required",
      });
      return;
    }
    next();
  }

  /**
   * Validate required fields
   */
  public static validateRequiredFields(fields: string[]) {
    return (req: Request, res: Response, next: NextFunction): void => {
      const missingFields: string[] = [];

      for (const field of fields) {
        if (!req.body[field] || req.body[field] === "") {
          missingFields.push(field);
        }
      }

      if (missingFields.length > 0) {
        res.status(400).json({
          success: false,
          message: "Missing required fields",
          missingFields,
        });
        return;
      }

      next();
    };
  }
}
