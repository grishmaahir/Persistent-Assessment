import request from "supertest";
import app from "../src/app";
import { TransactionModel } from "../src/models/transactionModel";

describe("Payment API Tests", () => {
  let transactionModel: TransactionModel;

  beforeEach(() => {
    // Clear transactions before each test
    transactionModel = TransactionModel.getInstance();
    transactionModel.clearTransactions();
  });

  afterEach(() => {
    // Clear transactions after each test to ensure isolation
    transactionModel.clearTransactions();
  });

  describe("POST /api/charge", () => {
    describe("Valid Requests", () => {
      it("should process a low-risk payment successfully", async () => {
        const paymentData = {
          amount: 5000, // $50.00
          currency: "USD",
          email: "customer@legitimate.com",
          domain: "legitimate.com",
        };

        const response = await request(app)
          .post("/api/charge")
          .send(paymentData)
          .expect(200);

        expect(response.body).toMatchObject({
          success: true,
          riskScore: expect.any(Number),
          explanation: expect.any(String),
          message: "Payment processed successfully",
        });

        expect(response.body.riskScore).toBeLessThan(0.5);
        expect(["stripe", "paypal"]).toContain(response.body.provider);
      });

      it("should process a medium-risk payment successfully", async () => {
        const paymentData = {
          amount: 15000, // $150.00
          currency: "EUR",
          email: "user@legitimate.com",
          domain: "legitimate.com",
        };

        const response = await request(app)
          .post("/api/charge")
          .send(paymentData)
          .expect(200);

        expect(response.body).toMatchObject({
          success: true,
          riskScore: expect.any(Number),
          explanation: expect.any(String),
        });

        // The risk score should be based on the large amount only
        expect(response.body.riskScore).toBeGreaterThan(0);
        expect(response.body.riskScore).toBeLessThan(0.5);
      });
    });

    describe("Invalid Requests", () => {
      it("should return 400 for missing amount", async () => {
        const paymentData = {
          currency: "USD",
          email: "test@example.com",
          domain: "example.com",
        };

        const response = await request(app)
          .post("/api/charge")
          .send(paymentData)
          .expect(400);

        expect(response.body).toMatchObject({
          success: false,
          message: "Validation failed",
          errors: expect.arrayContaining([
            "Amount must be a positive number greater than 0",
          ]),
        });
      });

      it("should return 400 for invalid currency", async () => {
        const paymentData = {
          amount: 1000,
          currency: "US", // Invalid 2-letter currency
          email: "test@example.com",
          domain: "example.com",
        };

        const response = await request(app)
          .post("/api/charge")
          .send(paymentData)
          .expect(400);

        expect(response.body).toMatchObject({
          success: false,
          message: "Validation failed",
          errors: expect.arrayContaining([
            "Currency must be a 3-letter currency code (e.g., USD, EUR, GBP)",
          ]),
        });
      });

      it("should return 400 for invalid email", async () => {
        const paymentData = {
          amount: 1000,
          currency: "USD",
          email: "invalid-email",
          domain: "example.com",
        };

        const response = await request(app)
          .post("/api/charge")
          .send(paymentData)
          .expect(400);

        expect(response.body).toMatchObject({
          success: false,
          message: "Validation failed",
          errors: expect.arrayContaining([
            "Email must be a valid email address",
          ]),
        });
      });

      it("should return 400 for missing request body", async () => {
        const response = await request(app).post("/api/charge").expect(400);

        expect(response.body).toMatchObject({
          success: false,
          message: "Request body is required",
        });
      });

      it("should return 400 for negative amount", async () => {
        const paymentData = {
          amount: -100,
          currency: "USD",
          email: "test@example.com",
          domain: "example.com",
        };

        const response = await request(app)
          .post("/api/charge")
          .send(paymentData)
          .expect(400);

        expect(response.body).toMatchObject({
          success: false,
          message: "Validation failed",
          errors: expect.arrayContaining([
            "Amount must be a positive number greater than 0",
          ]),
        });
      });
    });

    describe("Fraud Detection Tests", () => {
      it("should block payment with high fraud risk score (≥0.5)", async () => {
        const paymentData = {
          amount: 50000, // $500.00 - large amount
          currency: "USD",
          email: "test@test.com", // suspicious email
          domain: "suspicious.ru", // suspicious domain
        };

        const response = await request(app)
          .post("/api/charge")
          .send(paymentData)
          .expect(403);

        expect(response.body).toMatchObject({
          success: false,
          provider: "blocked",
          riskScore: expect.any(Number),
          explanation: expect.any(String),
          message: expect.stringContaining(
            "Payment blocked due to high fraud risk"
          ),
        });

        expect(response.body.riskScore).toBeGreaterThanOrEqual(0.5);
        expect(response.body.explanation).toContain("Payment blocked");
      });

      it("should allow payment with low fraud risk score (<0.5)", async () => {
        const paymentData = {
          amount: 1000, // $10.00
          currency: "USD",
          email: "customer@trusted.com",
          domain: "trusted.com",
        };

        const response = await request(app)
          .post("/api/charge")
          .send(paymentData)
          .expect(200);

        expect(response.body).toMatchObject({
          success: true,
          riskScore: expect.any(Number),
          explanation: expect.any(String),
        });

        expect(response.body.riskScore).toBeLessThan(0.5);
        expect(["stripe", "paypal"]).toContain(response.body.provider);
      });

      it("should detect suspicious domain (.ru)", async () => {
        const paymentData = {
          amount: 20000, // $200.00 - large amount to combine with suspicious domain
          currency: "USD",
          email: "customer@legitimate.com",
          domain: "suspicious.ru",
        };

        const response = await request(app)
          .post("/api/charge")
          .send(paymentData)
          .expect(403);

        expect(response.body.riskScore).toBeGreaterThanOrEqual(0.5);
        expect(response.body.explanation).toContain("suspicious domain");
      });

      it("should detect suspicious email pattern", async () => {
        const paymentData = {
          amount: 20000, // $200.00 - large amount to combine with suspicious email
          currency: "USD",
          email: "test@example.com",
          domain: "legitimate.com",
        };

        const response = await request(app)
          .post("/api/charge")
          .send(paymentData)
          .expect(403);

        expect(response.body.riskScore).toBeGreaterThanOrEqual(0.5);
        expect(response.body.explanation).toContain("suspicious email pattern");
      });
    });

    describe("Transaction Logging", () => {
      it("should log successful transaction", async () => {
        const paymentData = {
          amount: 1000,
          currency: "USD",
          email: "customer@legitimate.com",
          domain: "legitimate.com",
        };

        const response = await request(app)
          .post("/api/charge")
          .send(paymentData)
          .expect(200);

        // Check that transaction was logged
        const transactionsResponse = await request(app)
          .get("/api/transactions")
          .expect(200);

        expect(transactionsResponse.body.data).toHaveLength(1);
        expect(transactionsResponse.body.data[0]).toMatchObject({
          id: response.body.transactionId,
          amount: paymentData.amount,
          currency: paymentData.currency,
          email: paymentData.email,
          domain: paymentData.domain,
          status: "success",
        });
      });

      it("should log blocked transaction", async () => {
        const paymentData = {
          amount: 50000,
          currency: "USD",
          email: "test@test.com",
          domain: "suspicious.ru",
        };

        await request(app).post("/api/charge").send(paymentData).expect(403);

        // Check that blocked transaction was logged
        const transactionsResponse = await request(app)
          .get("/api/transactions")
          .expect(200);

        expect(transactionsResponse.body.data).toHaveLength(1);
        expect(transactionsResponse.body.data[0]).toMatchObject({
          status: "blocked",
          provider: "blocked",
          amount: paymentData.amount,
          currency: paymentData.currency,
          email: paymentData.email,
          domain: paymentData.domain,
        });
      });
    });
  });

  describe("GET /api/transactions", () => {
    it("should return all transactions", async () => {
      // Create some test transactions
      const paymentData1 = {
        amount: 1000,
        currency: "USD",
        email: "customer@legitimate.com",
        domain: "legitimate.com",
      };

      const paymentData2 = {
        amount: 50000,
        currency: "USD",
        email: "test@test.com",
        domain: "suspicious.ru",
      };

      await request(app).post("/api/charge").send(paymentData1);
      await request(app).post("/api/charge").send(paymentData2);

      const response = await request(app).get("/api/transactions").expect(200);

      expect(response.body).toMatchObject({
        success: true,
        count: 2,
      });

      expect(response.body.data).toHaveLength(2);
      expect(response.body.data[0]).toHaveProperty("id");
      expect(response.body.data[0]).toHaveProperty("timestamp");
      expect(response.body.data[0]).toHaveProperty("riskScore");
      expect(response.body.data[0]).toHaveProperty("explanation");
    });

    it("should return empty array when no transactions exist", async () => {
      const response = await request(app).get("/api/transactions").expect(200);

      expect(response.body).toMatchObject({
        success: true,
        count: 0,
      });

      expect(response.body.data).toHaveLength(0);
    });
  });

  describe("GET /api/transactions/stats", () => {
    it("should return transaction statistics", async () => {
      // Create test transactions
      const paymentData1 = {
        amount: 1000,
        currency: "USD",
        email: "customer@legitimate.com",
        domain: "legitimate.com",
      };

      const paymentData2 = {
        amount: 50000,
        currency: "USD",
        email: "test@test.com",
        domain: "suspicious.ru",
      };

      await request(app).post("/api/charge").send(paymentData1);
      await request(app).post("/api/charge").send(paymentData2);

      const response = await request(app)
        .get("/api/transactions/stats")
        .expect(200);

      expect(response.body).toMatchObject({
        success: true,
        data: {
          total: 2,
          successful: expect.any(Number),
          failed: expect.any(Number),
          blocked: expect.any(Number),
          totalAmount: expect.any(Number),
          successRate: expect.any(Number),
        },
      });
    });
  });
});
