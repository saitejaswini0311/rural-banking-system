import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { mutations, queries } from "../db.js";

const router = express.Router();

const createToken = (userId, role) => {
  return jwt.sign({ userId, role }, process.env.JWT_SECRET || "change_this_secret_before_production", {
    expiresIn: "7d"
  });
};

const publicUser = (user) => {
  const profile = queries.findUserWithAccountById(user.id);
  return {
    id: profile.id,
    fullName: profile.full_name,
    email: profile.email,
    phone: profile.phone,
    role: profile.role,
    upiId: profile.upi_id,
    village: profile.village,
    district: profile.district,
    state: profile.state,
    createdAt: profile.created_at,
    account: {
      accountNumber: profile.account_number,
      accountType: profile.account_type,
      balance: profile.balance,
      status: profile.account_status
    }
  };
};

router.post("/register", (req, res) => {
  const { fullName, email, phone, password, upiId, village, district, state } = req.body;

  if (!fullName || !email || !phone || !password || !upiId) {
    return res.status(400).json({ message: "Full name, email, phone, password, and UPI ID are required" });
  }

  if (queries.findUserByEmail(email)) {
    return res.status(409).json({ message: "Email already registered" });
  }
  if (queries.findUserByPhone(phone)) {
    return res.status(409).json({ message: "Phone number already registered" });
  }
  if (queries.findUserByUpi(upiId)) {
    return res.status(409).json({ message: "UPI ID already in use" });
  }

  const userId = mutations.createCustomer({
    full_name: fullName,
    email,
    phone,
    password_hash: bcrypt.hashSync(password, 10),
    upi_id: upiId,
    village: village || "",
    district: district || "",
    state: state || ""
  });

  const user = queries.findUserById(userId);
  const token = createToken(user.id, user.role);

  return res.status(201).json({
    message: "Account created successfully",
    token,
    user: publicUser(user)
  });
});

router.post("/login", (req, res) => {
  const { emailOrPhone, password } = req.body;
  if (!emailOrPhone || !password) {
    return res.status(400).json({ message: "Credentials are required" });
  }

  const user = queries.findUserByEmail(emailOrPhone) || queries.findUserByPhone(emailOrPhone);
  if (!user || !bcrypt.compareSync(password, user.passwordHash)) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const token = createToken(user.id, user.role);

  return res.json({
    message: "Login successful",
    token,
    user: publicUser(user)
  });
});

router.get("/me", (req, res) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Authorization token missing" });
  }

  try {
    const token = header.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "change_this_secret_before_production");
    const user = queries.findUserById(decoded.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    return res.json({ user: publicUser(user) });
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
});

export default router;
