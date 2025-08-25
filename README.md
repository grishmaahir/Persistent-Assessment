# Fraud Detection Payment Service

A robust Express.js TypeScript application that processes online payments with intelligent fraud detection capabilities. The service routes payments to Stripe or PayPal based on calculated fraud risk scores and provides detailed explanations for payment decisions.

## 🚀 Features

- **Fraud Detection**: Configurable heuristics for detecting suspicious payments
- **Payment Routing**: Intelligent routing to Stripe (low risk) or PayPal (medium risk)
- **Transaction Logging**: In-memory storage of all payment transactions
- **Human-Readable Explanations**: AI-like explanations for payment decisions
- **RESTful API**: Clean API endpoints for payment processing
- **Comprehensive Testing**: Jest and Supertest for thorough test coverage
- **Docker Support**: Containerized deployment with Docker and Docker Compose

## 📋 Prerequisites

- Node.js 18+
- npm or yarn
- Docker (optional, for containerized deployment)

## 🛠️ Installation

### Local Development

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd fraud-detection-payment-service
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Build the project**

   ```bash
   npm run build
   ```

4. **Start development server**
   ```bash
   npm run dev
   ```

The server will start on `http://localhost:3000`

### Docker Deployment

1. **Build and run with Docker Compose**

   ```bash
   docker-compose up --build
   ```

2. **For development with hot reload**
   ```bash
   docker-compose --profile dev up --build
   ```

## 🧪 Testing

Run the test suite:

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

## 📚 API Documentation

### Base URL

```
http://localhost:3000
```

### Endpoints

#### POST /api/charge

Process a payment with fraud detection.

**Request Body:**

```json
{
  "amount": 5000,
  "currency": "USD",
  "email": "customer@example.com",
  "domain": "example.com"
}
```

**Response:**

```json
{
  "success": true,
  "transactionId": "txn_abc123",
  "provider": "stripe",
  "riskScore": 0.15,
  "explanation": "Payment of $50.00 processed successfully through Stripe. Risk score: 15.0% (LOW risk). This transaction was routed to Stripe due to low fraud risk indicators.",
  "message": "Payment processed successfully"
}
```

#### GET /api/transactions

Get all stored transactions.

**Response:**

```json
{
  "success": true,
  "data": [
    {
      "id": "txn_abc123",
      "provider": "stripe",
      "status": "success",
      "riskScore": 0.15,
      "explanation": "...",
      "timestamp": "2024-01-01T12:00:00.000Z",
      "amount": 5000,
      "currency": "USD",
      "email": "customer@example.com",
      "domain": "example.com"
    }
  ],
  "count": 1
}
```

#### GET /api/transactions/stats

Get transaction statistics.

**Response:**

```json
{
  "success": true,
  "data": {
    "total": 10,
    "successful": 8,
    "failed": 1,
    "blocked": 1,
    "totalAmount": 50000,
    "successRate": 80.0
  }
}
```

#### GET /health

Health check endpoint.

## 🔍 Fraud Detection Logic

### Risk Factors

The fraud detection system evaluates payments based on three main factors:

1. **Large Amount** (Weight: 30%)

   - Threshold: $100.00 (10,000 cents)
   - Risk increases proportionally with amount above threshold

2. **Suspicious Domain** (Weight: 40%)

   - High-risk domains: `.ru`, `.cn`, `.test`, `test.com`, `example.com`
   - Full risk score (1.0) for any suspicious domain match

3. **Suspicious Email** (Weight: 30%)
   - High-risk patterns: `test@`, `admin@`, `fake@`, `spam@`
   - Full risk score (1.0) for any suspicious email pattern

### Risk Thresholds

- **Low Risk** (< 0.3): Routed to Stripe
- **Medium Risk** (0.3 - 0.5): Routed to PayPal
- **High Risk** (≥ 0.5): Payment blocked

### Configuration

Fraud rules are configurable in `src/config/fraudRules.ts`:

```typescript
export const fraudConfig: FraudConfig = {
  rules: [
    {
      name: "largeAmount",
      weight: 0.3,
      threshold: 10000, // $100.00
    },
    {
      name: "suspiciousDomain",
      weight: 0.4,
      suspiciousValues: [".ru", ".cn", ".test", "test.com"],
    },
    {
      name: "suspiciousEmail",
      weight: 0.3,
      suspiciousValues: ["test@", "admin@", "fake@"],
    },
  ],
  highRiskThreshold: 0.5,
  mediumRiskThreshold: 0.3,
};
```

## 🤖 AI Usage Notes

The application includes an `ExplanationService` that generates human-readable explanations for payment decisions. This service:

- **Analyzes Risk Factors**: Identifies specific reasons for risk assessment
- **Provides Context**: Explains why payments were allowed or blocked
- **Uses Natural Language**: Generates explanations similar to LLM responses
- **Maintains Transparency**: Helps users understand payment decisions

**Example Explanations:**

- _"Payment blocked due to suspicious domain: suspicious.ru. Risk score: 85.0% (HIGH risk)."_
- _"Payment of $50.00 processed successfully through Stripe. Risk score: 15.0% (LOW risk)."_

## 🏗️ Project Structure

```
src/
├── app.ts                 # Express application setup
├── server.ts              # Server entry point
├── types/
│   └── index.ts          # TypeScript interfaces
├── config/
│   └── fraudRules.ts     # Fraud detection configuration
├── services/
│   ├── fraudDetectionService.ts  # Fraud score calculation
│   ├── paymentService.ts         # Payment processing
│   └── explanationService.ts     # AI-like explanations
├── models/
│   └── transactionModel.ts       # Transaction storage
├── controllers/
│   └── paymentController.ts      # Request handlers
├── routes/
│   └── paymentRoutes.ts          # API routes
└── middleware/
    └── validationMiddleware.ts   # Input validation
```

## 🔧 Configuration

### Environment Variables

- `PORT`: Server port (default: 3000)
- `NODE_ENV`: Environment mode (development/production)
- `ALLOWED_ORIGINS`: CORS allowed origins (default: \*)

### Fraud Detection Tuning

Modify `src/config/fraudRules.ts` to adjust:

- Risk factor weights
- Suspicious domain/email patterns
- Amount thresholds
- Risk level boundaries

## 🚨 Assumptions Made

1. **Payment Providers**:

   - Stripe and PayPal integrations are simulated
   - Real implementations would require API keys and SDK setup

2. **Data Storage**:

   - Transactions stored in-memory (not persistent)
   - Production should use a database (PostgreSQL, MongoDB, etc.)

3. **Security**:

   - Basic validation implemented
   - Production should include authentication, rate limiting, etc.

4. **Fraud Detection**:

   - Simple rule-based system
   - Production should include ML models, external fraud services

5. **Error Handling**:

   - Basic error responses
   - Production should include detailed logging and monitoring

6. **Testing**:
   - Unit and integration tests included
   - Production should include load testing and security testing

## 🚀 Production Considerations

1. **Database**: Replace in-memory storage with persistent database
2. **Authentication**: Add JWT or OAuth authentication
3. **Rate Limiting**: Implement API rate limiting
4. **Logging**: Add structured logging (Winston, Pino)
5. **Monitoring**: Add health checks and metrics
6. **Security**: Implement HTTPS, input sanitization, CORS policies
7. **Payment Providers**: Integrate real Stripe and PayPal SDKs
8. **Fraud Services**: Integrate with external fraud detection services

## 📄 License

MIT License - see LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Run the test suite
6. Submit a pull request

## 📞 Support

For questions or issues, please open an issue on GitHub or contact the development team.
