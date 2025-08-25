import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import paymentRoutes from "./routes/paymentRoutes";

const app = express();

// Security middleware
app.use(helmet());

// CORS middleware
app.use(
  cors({
    origin: process.env.ALLOWED_ORIGINS?.split(",") || "*",
    credentials: true,
  })
);

// Logging middleware
app.use(morgan("combined"));

// Body parsing middleware
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Health check endpoint
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || "development",
  });
});

// API routes
app.use("/api", paymentRoutes);

// Root endpoint
app.get("/", (req, res) => {
  res.status(200).json({
    message: "Fraud Detection Payment Service API",
    version: "1.0.0",
    endpoints: {
      health: "GET /health",
      charge: "POST /api/charge",
      transactions: "GET /api/transactions",
      stats: "GET /api/transactions/stats",
    },
  });
});

// 404 handler
app.use("*", (req, res) => {
  res.status(404).json({
    success: false,
    message: "Endpoint not found",
    path: req.originalUrl,
  });
});

// Global error handler
app.use(
  (
    error: any,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    console.error("Global error handler:", error);

    res.status(error.status || 500).json({
      success: false,
      message: error.message || "Internal server error",
      ...(process.env.NODE_ENV === "development" && {
        stack: (error as Error).stack,
      }),
    });
  }
);

export default app;
