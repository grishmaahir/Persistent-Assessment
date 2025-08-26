# Fraud Detection Payment Service

A robust Express.js TypeScript application that processes online payments with intelligent fraud detection capabilities. The service routes payments to Stripe or PayPal based on calculated fraud risk scores and provides detailed explanations for payment decisions.

## 🚀 Features

- **Fraud Detection**: Configurable heuristics for detecting suspicious payments
- **Payment Routing**: Intelligent routing to Stripe (low risk) or PayPal (medium risk)
- **Transaction Logging**: In-memory storage of all payment transactions
- **AI-Powered Explanations**: OpenAI LLM integration for natural-language explanations of payment decisions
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

The application includes an `ExplanationService` that uses OpenAI's GPT models to generate natural-language explanations for payment decisions. This service:

- **LLM Integration**: Uses OpenAI GPT-3.5-turbo for generating explanations
- **Fallback System**: Falls back to hardcoded explanations if LLM is unavailable
- **Professional Tone**: Generates helpful, professional explanations
- **Risk Context**: Provides detailed context about why decisions were made

### OpenAI Setup (Optional)

To enable LLM-powered explanations:

1. **Get OpenAI API Key**: Sign up at [OpenAI Platform](https://platform.openai.com/api-keys)
2. **Set Environment Variable**: Add your API key to `.env` file:
   ```bash
   OPENAI_API_KEY=your_api_key_here
   OPENAI_MODEL=gpt-3.5-turbo  # Optional, defaults to gpt-3.5-turbo
   ```
3. **Restart Application**: The service will automatically use LLM explanations

### Example Explanations:

**With LLM (OpenAI):**

- _"Your payment of $200.00 was blocked due to multiple risk factors including the suspicious domain 'suspicious.ru' and the large transaction amount. Our fraud detection system flagged this as high risk (85.0%) to protect your account security. We recommend using a different payment method or contacting support for assistance."_

**Without LLM (Fallback):**

- _"Payment blocked due to suspicious domain: suspicious.ru. Risk score: 85.0% (HIGH risk). This transaction was flagged by our fraud detection system and has been automatically blocked for your security."_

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
- `OPENAI_API_KEY`: OpenAI API key for LLM explanations (optional)
- `OPENAI_MODEL`: OpenAI model to use (default: gpt-3.5-turbo)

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
