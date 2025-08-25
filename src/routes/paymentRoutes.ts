import { Router } from "express";
import { PaymentController } from "../controllers/paymentController";
import { ValidationMiddleware } from "../middleware/validationMiddleware";

const router = Router();
const paymentController = new PaymentController();

/**
 * @route POST /charge
 * @desc Process a payment with fraud detection
 * @access Public
 */
router.post(
  "/charge",
  ValidationMiddleware.validateRequestBody,
  ValidationMiddleware.validatePaymentRequest,
  paymentController.charge.bind(paymentController)
);

/**
 * @route GET /transactions
 * @desc Get all transactions
 * @access Public
 */
router.get(
  "/transactions",
  paymentController.getTransactions.bind(paymentController)
);

/**
 * @route GET /transactions/stats
 * @desc Get transaction statistics
 * @access Public
 */
router.get(
  "/transactions/stats",
  paymentController.getTransactionStats.bind(paymentController)
);

export default router;
