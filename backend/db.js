import bcrypt from "bcryptjs";
import { JSONFileSyncPreset } from "lowdb/node";

const defaultData = {
  users: [],
  accounts: [],
  transactions: [],
  loanRequests: [],
  counters: {
    users: 0,
    accounts: 0,
    transactions: 0,
    loanRequests: 0
  }
};

const db = JSONFileSyncPreset(
  process.env.DB_FILE || "rural_banking.json",
  defaultData
);


const now = () => new Date().toISOString();

const nextId = (key) => {
  db.data.counters[key] += 1;
  return db.data.counters[key];
};

const createAccountNumber = () => {
  return `51${Date.now().toString().slice(-8)}${Math.floor(1000 + Math.random() * 9000)}`;
};

const createReference = (prefix) => {
  return `${prefix}-${Date.now()}-${Math.floor(100000 + Math.random() * 900000)}`;
};

const save = () => {
  db.write();
};

const getUserById = (id) => db.data.users.find((user) => user.id === Number(id));
const getAccountByUserId = (userId) => db.data.accounts.find((account) => account.userId === Number(userId));

const seedDb = () => {
  if (db.data.users.length > 0) {
    return;
  }

  const seedUsers = [
    {
      fullName: "Ramesh Sharma",
      email: "ramesh@ruralbank.demo",
      phone: "9876543210",
      passwordHash: bcrypt.hashSync("Ramesh@123", 10),
      role: "customer",
      upiId: "ramesh@ruralbank",
      village: "Rampur",
      district: "Varanasi",
      state: "Uttar Pradesh",
      openingBalance: 24500,
      currentBalance: 23300
    },
    {
      fullName: "Sita Devi",
      email: "sita@ruralbank.demo",
      phone: "9876501234",
      passwordHash: bcrypt.hashSync("Sita@123", 10),
      role: "customer",
      upiId: "sita@ruralbank",
      village: "Bhagwanpur",
      district: "Patna",
      state: "Bihar",
      openingBalance: 18200,
      currentBalance: 19400
    },
    {
      fullName: "Mohan Yadav",
      email: "mohan@ruralbank.demo",
      phone: "9811102233",
      passwordHash: bcrypt.hashSync("Mohan@123", 10),
      role: "customer",
      upiId: "mohan@ruralbank",
      village: "Kheda",
      district: "Nagpur",
      state: "Maharashtra",
      openingBalance: 31500,
      currentBalance: 31500
    },
    {
      fullName: "Anita Verma",
      email: "manager@ruralbank.demo",
      phone: "9898989898",
      passwordHash: bcrypt.hashSync("Admin@123", 10),
      role: "admin",
      upiId: "manager@ruralbank",
      village: "Regional Office",
      district: "Lucknow",
      state: "Uttar Pradesh",
      openingBalance: 0,
      currentBalance: 0
    }
  ];

  for (const user of seedUsers) {
    const userId = nextId("users");
    db.data.users.push({
      id: userId,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      passwordHash: user.passwordHash,
      role: user.role,
      upiId: user.upiId,
      village: user.village,
      district: user.district,
      state: user.state,
      createdAt: now()
    });

    const accountId = nextId("accounts");
    db.data.accounts.push({
      id: accountId,
      userId,
      accountNumber: createAccountNumber(),
      accountType: user.role === "admin" ? "Manager" : "Savings",
      balance: user.currentBalance,
      status: "Active",
      createdAt: now()
    });

    if (user.role === "customer") {
      db.data.transactions.push({
        id: nextId("transactions"),
        reference: createReference("DEP"),
        userId,
        accountId,
        type: "Deposit",
        amount: user.openingBalance,
        direction: "credit",
        counterpartyName: "Initial Deposit",
        counterpartyUpiId: null,
        note: "Seeded opening balance",
        status: "Completed",
        balanceAfter: user.openingBalance,
        createdAt: now()
      });
    }
  }

  const ramesh = queries.findUserByEmail("ramesh@ruralbank.demo");
  const sita = queries.findUserByEmail("sita@ruralbank.demo");

  db.data.transactions.push({
    id: nextId("transactions"),
    reference: createReference("TRF"),
    userId: ramesh.id,
    accountId: getAccountByUserId(ramesh.id).id,
    type: "Transfer",
    amount: 1200,
    direction: "debit",
    counterpartyName: "Sita Devi",
    counterpartyUpiId: "sita@ruralbank",
    note: "Fertilizer payment",
    status: "Completed",
    balanceAfter: 23300,
    createdAt: now()
  });

  db.data.transactions.push({
    id: nextId("transactions"),
    reference: createReference("TRF"),
    userId: sita.id,
    accountId: getAccountByUserId(sita.id).id,
    type: "Transfer",
    amount: 1200,
    direction: "credit",
    counterpartyName: "Ramesh Sharma",
    counterpartyUpiId: "ramesh@ruralbank",
    note: "Fertilizer payment",
    status: "Completed",
    balanceAfter: 19400,
    createdAt: now()
  });

  const mohan = queries.findUserByEmail("mohan@ruralbank.demo");

  db.data.loanRequests.push({
    id: nextId("loanRequests"),
    userId: mohan.id,
    requestedAmount: 85000,
    purpose: "Tractor maintenance and seeds",
    termMonths: 18,
    status: "Pending",
    remarks: "Awaiting branch review",
    requestedAt: now(),
    reviewedAt: null
  });

  db.data.loanRequests.push({
    id: nextId("loanRequests"),
    userId: sita.id,
    requestedAmount: 40000,
    purpose: "Dairy expansion",
    termMonths: 12,
    status: "Approved",
    remarks: "Approved based on stable account activity",
    requestedAt: now(),
    reviewedAt: now()
  });

  save();
};

export const queries = {
  findUserByEmail(email) {
    return db.data.users.find((user) => user.email === email);
  },
  findUserByPhone(phone) {
    return db.data.users.find((user) => user.phone === phone);
  },
  findUserById(id) {
    return getUserById(id);
  },
  findUserByUpi(upiId) {
    return db.data.users.find((user) => user.upiId === upiId);
  },
  findUserWithAccountById(id) {
    const user = getUserById(id);
    if (!user) {
      return null;
    }
    const account = getAccountByUserId(id);
    return {
      id: user.id,
      full_name: user.fullName,
      email: user.email,
      phone: user.phone,
      role: user.role,
      upi_id: user.upiId,
      village: user.village,
      district: user.district,
      state: user.state,
      created_at: user.createdAt,
      account_number: account.accountNumber,
      account_type: account.accountType,
      balance: account.balance,
      account_status: account.status
    };
  },
  findRecipientByUpi(upiId) {
    const user = db.data.users.find((entry) => entry.upiId === upiId && entry.role === "customer");
    if (!user) {
      return null;
    }
    const account = getAccountByUserId(user.id);
    return {
      id: user.id,
      full_name: user.fullName,
      upi_id: user.upiId,
      account_id: account.id,
      balance: account.balance
    };
  },
  listCustomerTransactions(userId) {
    return db.data.transactions
      .filter((item) => item.userId === Number(userId))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt) || b.id - a.id)
      .slice(0, 50)
      .map((item) => ({
        reference: item.reference,
        type: item.type,
        amount: item.amount,
        direction: item.direction,
        counterparty_name: item.counterpartyName,
        counterparty_upi_id: item.counterpartyUpiId,
        note: item.note,
        status: item.status,
        balance_after: item.balanceAfter,
        created_at: item.createdAt
      }));
  },
  listCustomerLoans(userId) {
    return db.data.loanRequests
      .filter((item) => item.userId === Number(userId))
      .sort((a, b) => new Date(b.requestedAt) - new Date(a.requestedAt) || b.id - a.id)
      .map((item) => ({
        id: item.id,
        requested_amount: item.requestedAmount,
        purpose: item.purpose,
        term_months: item.termMonths,
        status: item.status,
        remarks: item.remarks,
        requested_at: item.requestedAt,
        reviewed_at: item.reviewedAt
      }));
  },
  listAccounts() {
    return db.data.users
      .filter((user) => user.role === "customer")
      .map((user) => {
        const account = getAccountByUserId(user.id);
        return {
          id: user.id,
          full_name: user.fullName,
          email: user.email,
          phone: user.phone,
          upi_id: user.upiId,
          village: user.village,
          district: user.district,
          state: user.state,
          created_at: user.createdAt,
          account_number: account.accountNumber,
          account_type: account.accountType,
          balance: account.balance,
          status: account.status
        };
      })
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at) || b.id - a.id);
  },
  listTransactions() {
    return db.data.transactions
      .map((item) => {
        const user = getUserById(item.userId);
        return {
          id: item.id,
          reference: item.reference,
          type: item.type,
          amount: item.amount,
          direction: item.direction,
          counterparty_name: item.counterpartyName,
          counterparty_upi_id: item.counterpartyUpiId,
          note: item.note,
          status: item.status,
          balance_after: item.balanceAfter,
          created_at: item.createdAt,
          full_name: user.fullName,
          upi_id: user.upiId
        };
      })
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at) || b.id - a.id)
      .slice(0, 200);
  },
  listLoans() {
    return db.data.loanRequests
      .map((item) => {
        const user = getUserById(item.userId);
        return {
          id: item.id,
          requested_amount: item.requestedAmount,
          purpose: item.purpose,
          term_months: item.termMonths,
          status: item.status,
          remarks: item.remarks,
          requested_at: item.requestedAt,
          reviewed_at: item.reviewedAt,
          full_name: user.fullName,
          email: user.email,
          phone: user.phone,
          upi_id: user.upiId
        };
      })
      .sort((a, b) => {
        const aPending = a.status === "Pending" ? 0 : 1;
        const bPending = b.status === "Pending" ? 0 : 1;
        if (aPending !== bPending) {
          return aPending - bPending;
        }
        return new Date(b.requested_at) - new Date(a.requested_at) || b.id - a.id;
      });
  }
};

export const mutations = {
  createCustomer(user) {
    const userId = nextId("users");
    db.data.users.push({
      id: userId,
      fullName: user.full_name,
      email: user.email,
      phone: user.phone,
      passwordHash: user.password_hash,
      role: "customer",
      upiId: user.upi_id,
      village: user.village || "",
      district: user.district || "",
      state: user.state || "",
      createdAt: now()
    });

    db.data.accounts.push({
      id: nextId("accounts"),
      userId,
      accountNumber: createAccountNumber(),
      accountType: "Savings",
      balance: 0,
      status: "Active",
      createdAt: now()
    });

    save();
    return userId;
  },
  deposit(userId, amount, note = "Cash deposit") {
    const account = getAccountByUserId(userId);
    account.balance = Number(account.balance) + Number(amount);
    db.data.transactions.push({
      id: nextId("transactions"),
      reference: createReference("DEP"),
      userId: Number(userId),
      accountId: account.id,
      type: "Deposit",
      amount: Number(amount),
      direction: "credit",
      counterpartyName: "Self",
      counterpartyUpiId: null,
      note,
      status: "Completed",
      balanceAfter: account.balance,
      createdAt: now()
    });
    save();
    return account.balance;
  },
  withdraw(userId, amount, note = "Cash withdrawal") {
    const account = getAccountByUserId(userId);
    if (Number(account.balance) < Number(amount)) {
      throw new Error("Insufficient balance");
    }
    account.balance = Number(account.balance) - Number(amount);
    db.data.transactions.push({
      id: nextId("transactions"),
      reference: createReference("WDL"),
      userId: Number(userId),
      accountId: account.id,
      type: "Withdraw",
      amount: Number(amount),
      direction: "debit",
      counterpartyName: "Self",
      counterpartyUpiId: null,
      note,
      status: "Completed",
      balanceAfter: account.balance,
      createdAt: now()
    });
    save();
    return account.balance;
  },
  transfer(senderId, recipientUpiId, amount, note = "UPI transfer") {
    const sender = getUserById(senderId);
    const senderAccount = getAccountByUserId(senderId);
    const recipient = db.data.users.find((user) => user.upiId === recipientUpiId && user.role === "customer");

    if (!recipient) {
      throw new Error("Recipient UPI ID not found");
    }
    if (recipient.id === sender.id) {
      throw new Error("Cannot transfer to your own UPI ID");
    }
    if (Number(senderAccount.balance) < Number(amount)) {
      throw new Error("Insufficient balance");
    }

    const recipientAccount = getAccountByUserId(recipient.id);
    senderAccount.balance = Number(senderAccount.balance) - Number(amount);
    recipientAccount.balance = Number(recipientAccount.balance) + Number(amount);

    db.data.transactions.push({
      id: nextId("transactions"),
      reference: createReference("TRF"),
      userId: sender.id,
      accountId: senderAccount.id,
      type: "Transfer",
      amount: Number(amount),
      direction: "debit",
      counterpartyName: recipient.fullName,
      counterpartyUpiId: recipient.upiId,
      note,
      status: "Completed",
      balanceAfter: senderAccount.balance,
      createdAt: now()
    });

    db.data.transactions.push({
      id: nextId("transactions"),
      reference: createReference("TRF"),
      userId: recipient.id,
      accountId: recipientAccount.id,
      type: "Transfer",
      amount: Number(amount),
      direction: "credit",
      counterpartyName: sender.fullName,
      counterpartyUpiId: sender.upiId,
      note,
      status: "Completed",
      balanceAfter: recipientAccount.balance,
      createdAt: now()
    });

    save();
    return { senderBalance: senderAccount.balance, recipientName: recipient.fullName };
  },
  createLoanRequest(userId, payload) {
    const loanId = nextId("loanRequests");
    db.data.loanRequests.push({
      id: loanId,
      userId: Number(userId),
      requestedAmount: Number(payload.requested_amount),
      purpose: payload.purpose,
      termMonths: Number(payload.term_months),
      status: "Pending",
      remarks: "",
      requestedAt: now(),
      reviewedAt: null
    });
    save();
    return loanId;
  },
  reviewLoan(loanId, status, remarks) {
    const loan = db.data.loanRequests.find((item) => item.id === Number(loanId));
    if (!loan) {
      return null;
    }
    loan.status = status;
    loan.remarks = remarks;
    loan.reviewedAt = now();
    save();
    return loan;
  }
};

seedDb();

export default {
  data: db.data
};
