import { FraudConfig } from "../types";

export const fraudConfig: FraudConfig = {
  rules: [
    {
      name: "largeAmount",
      weight: 0.3,
      threshold: 10000, // Amount in cents (100 USD)
    },
    {
      name: "suspiciousDomain",
      weight: 0.4,
      suspiciousValues: [
        ".ru",
        ".cn",
        ".test",
        ".local",
        ".dev",
        "test.com",
        "example.com",
        "localhost",
        "suspicious-domain.com",
        "fake-payment.com",
      ],
    },
    {
      name: "suspiciousEmail",
      weight: 0.3,
      suspiciousValues: [
        "test@",
        "admin@",
        "root@",
        "noreply@",
        "fake@",
        "spam@",
        "suspicious@",
      ],
    },
  ],
  highRiskThreshold: 0.5,
  mediumRiskThreshold: 0.3,
};
