export interface Transaction {
  id: string;
  provider: "stripe" | "paypal" | "blocked";
  status: "success" | "failed" | "blocked";
  riskScore: number;
  explanation: string;
  timestamp: Date;
  amount: number;
  currency: string;
  email: string;
  domain: string;
}

export interface PaymentRequest {
  amount: number;
  currency: string;
  email: string;
  domain: string;
}

export interface PaymentResponse {
  success: boolean;
  transactionId?: string;
  provider?: string;
  riskScore: number;
  explanation: string;
  message: string;
}

export interface FraudRule {
  name: string;
  weight: number;
  threshold?: number;
  suspiciousValues?: string[];
}

export interface FraudConfig {
  rules: FraudRule[];
  highRiskThreshold: number;
  mediumRiskThreshold: number;
}
