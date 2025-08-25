import { Transaction } from "../types";

export class TransactionModel {
  private static instance: TransactionModel;
  private transactions: Transaction[] = [];

  public static getInstance(): TransactionModel {
    if (!TransactionModel.instance) {
      TransactionModel.instance = new TransactionModel();
    }
    return TransactionModel.instance;
  }

  private constructor() {}

  /**
   * Store a new transaction
   * @param transaction - Transaction to store
   * @returns Stored transaction
   */
  public createTransaction(transaction: Omit<Transaction, "id">): Transaction {
    const newTransaction: Transaction = {
      ...transaction,
      id: this.generateTransactionId(),
    };

    this.transactions.push(newTransaction);
    return newTransaction;
  }

  /**
   * Get all transactions
   * @returns Array of all transactions
   */
  public getAllTransactions(): Transaction[] {
    return [...this.transactions];
  }

  /**
   * Get transaction by ID
   * @param id - Transaction ID
   * @returns Transaction or null if not found
   */
  public getTransactionById(id: string): Transaction | null {
    return this.transactions.find((t) => t.id === id) || null;
  }

  /**
   * Get transactions by status
   * @param status - Transaction status
   * @returns Array of transactions with specified status
   */
  public getTransactionsByStatus(status: Transaction["status"]): Transaction[] {
    return this.transactions.filter((t) => t.status === status);
  }

  /**
   * Get transactions by provider
   * @param provider - Payment provider
   * @returns Array of transactions with specified provider
   */
  public getTransactionsByProvider(
    provider: Transaction["provider"]
  ): Transaction[] {
    return this.transactions.filter((t) => t.provider === provider);
  }

  /**
   * Get transactions within date range
   * @param startDate - Start date
   * @param endDate - End date
   * @returns Array of transactions within date range
   */
  public getTransactionsByDateRange(
    startDate: Date,
    endDate: Date
  ): Transaction[] {
    return this.transactions.filter(
      (t) => t.timestamp >= startDate && t.timestamp <= endDate
    );
  }

  /**
   * Get transaction statistics
   * @returns Transaction statistics
   */
  public getTransactionStats() {
    const total = this.transactions.length;
    const successful = this.transactions.filter(
      (t) => t.status === "success"
    ).length;
    const failed = this.transactions.filter(
      (t) => t.status === "failed"
    ).length;
    const blocked = this.transactions.filter(
      (t) => t.status === "blocked"
    ).length;

    const totalAmount = this.transactions
      .filter((t) => t.status === "success")
      .reduce((sum, t) => sum + t.amount, 0);

    return {
      total,
      successful,
      failed,
      blocked,
      totalAmount,
      successRate: total > 0 ? (successful / total) * 100 : 0,
    };
  }

  /**
   * Generate unique transaction ID
   * @returns Unique transaction ID
   */
  private generateTransactionId(): string {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substr(2, 9);
    return `txn_${timestamp}_${random}`;
  }

  /**
   * Clear all transactions (for testing purposes)
   */
  public clearTransactions(): void {
    this.transactions = [];
  }
}
