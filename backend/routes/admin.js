import express from "express";
import { mutations, queries } from "../db.js";

const router = express.Router();

router.get("/summary", (req, res) => {
  const accounts = queries.listAccounts();
  const loans = queries.listLoans();
  const transactions = queries.listTransactions();

  const totalBalance = accounts.reduce((sum, account) => sum + Number(account.balance), 0);
  const pendingLoanAmount = loans
    .filter((loan) => loan.status === "Pending")
    .reduce((sum, loan) => sum + Number(loan.requested_amount), 0);

  return res.json({
    metrics: {
      totalCustomers: accounts.length,
      totalDeposits: totalBalance,
      totalTransactions: transactions.length,
      pendingLoans: loans.filter((loan) => loan.status === "Pending").length,
      pendingLoanAmount
    },
    accounts,
    loans,
    transactions
  });
});

router.get("/accounts", (req, res) => {
  return res.json({ accounts: queries.listAccounts() });
});

router.get("/transactions", (req, res) => {
  return res.json({ transactions: queries.listTransactions() });
});

router.get("/loans", (req, res) => {
  return res.json({ loans: queries.listLoans() });
});

router.patch("/loans/:loanId", (req, res) => {
  const loanId = Number(req.params.loanId);
  const status = req.body.status;
  const remarks = (req.body.remarks || "").trim();

  if (!["Approved", "Rejected"].includes(status)) {
    return res.status(400).json({ message: "Status must be Approved or Rejected" });
  }

  const existing = queries.listLoans().find((loan) => loan.id === loanId);
  if (!existing) {
    return res.status(404).json({ message: "Loan request not found" });
  }

  mutations.reviewLoan(loanId, status, remarks || `Loan ${status.toLowerCase()} by bank manager`);
  return res.json({ message: `Loan request ${status.toLowerCase()}` });
});

export default router;
