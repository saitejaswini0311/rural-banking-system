import express from "express";
import { mutations, queries } from "../db.js";

const router = express.Router();

const toNumber = (value) => Number(value);

router.get("/dashboard", (req, res) => {
  const profile = queries.findUserWithAccountById(req.user.id);
  const transactions = queries.listCustomerTransactions(req.user.id);
  const loans = queries.listCustomerLoans(req.user.id);

  return res.json({
    profile: {
      fullName: profile.full_name,
      email: profile.email,
      phone: profile.phone,
      upiId: profile.upi_id,
      village: profile.village,
      district: profile.district,
      state: profile.state,
      accountNumber: profile.account_number,
      accountType: profile.account_type,
      balance: profile.balance
    },
    transactions,
    loans,
    stats: {
      totalDeposits: transactions
        .filter((item) => item.direction === "credit")
        .reduce((sum, item) => sum + Number(item.amount), 0),
      totalWithdrawals: transactions
        .filter((item) => item.direction === "debit")
        .reduce((sum, item) => sum + Number(item.amount), 0),
      pendingLoans: loans.filter((item) => item.status === "Pending").length
    }
  });
});

router.get("/transactions", (req, res) => {
  return res.json({ transactions: queries.listCustomerTransactions(req.user.id) });
});

router.get("/loans", (req, res) => {
  return res.json({ loans: queries.listCustomerLoans(req.user.id) });
});

router.post("/deposit", (req, res) => {
  const amount = toNumber(req.body.amount);
  if (!amount || amount <= 0) {
    return res.status(400).json({ message: "Enter a valid deposit amount" });
  }

  const balance = mutations.deposit(req.user.id, amount, req.body.note || "Cash deposit");
  return res.json({ message: "Deposit successful", balance });
});

router.post("/withdraw", (req, res) => {
  const amount = toNumber(req.body.amount);
  if (!amount || amount <= 0) {
    return res.status(400).json({ message: "Enter a valid withdrawal amount" });
  }

  try {
    const balance = mutations.withdraw(req.user.id, amount, req.body.note || "Cash withdrawal");
    return res.json({ message: "Withdrawal successful", balance });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
});

router.post("/transfer", (req, res) => {
  const amount = toNumber(req.body.amount);
  const upiId = (req.body.upiId || "").trim();
  if (!amount || amount <= 0 || !upiId) {
    return res.status(400).json({ message: "Recipient UPI ID and valid amount are required" });
  }

  try {
    const result = mutations.transfer(req.user.id, upiId, amount, req.body.note || "UPI transfer");
    return res.json({
      message: `Transfer completed to ${result.recipientName}`,
      balance: result.senderBalance
    });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
});

router.post("/loan-requests", (req, res) => {
  const requestedAmount = toNumber(req.body.requestedAmount);
  const termMonths = parseInt(req.body.termMonths, 10);
  const purpose = (req.body.purpose || "").trim();

  if (!requestedAmount || requestedAmount <= 0 || !termMonths || termMonths <= 0 || !purpose) {
    return res.status(400).json({ message: "Loan amount, purpose, and term are required" });
  }

  const loanId = mutations.createLoanRequest(req.user.id, {
    requested_amount: requestedAmount,
    purpose,
    term_months: termMonths
  });

  return res.status(201).json({
    message: "Loan request submitted",
    loanId
  });
});

export default router;
