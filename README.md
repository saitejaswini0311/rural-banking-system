# Rural Banking System

A full-stack rural banking application with:

- Customer account registration and login
- Deposit, withdraw, and UPI-based money transfer
- Loan request submission
- Manager dashboard for customer accounts, transactions, and loan approvals
- Seeded demo users and persistent backend storage

## Tech Stack

- Frontend: React + Vite
- Backend: Node.js + Express
- Database: Persistent JSON database using LowDB

## Run Locally

### Backend

1. Open terminal in `backend`
2. Copy `.env.example` to `.env`
3. Run:

```bash
npm install
npm run dev
```

Backend runs on `http://localhost:5000`

### Frontend

1. Open another terminal in `frontend`
2. Run:

```bash
npm install
npm run dev
```

Frontend runs on `http://localhost:5173`

## Demo Accounts

### Customers

- Ramesh Sharma
  - Login: `ramesh@ruralbank.demo`
  - Password: `Ramesh@123`
  - UPI ID: `ramesh@ruralbank`

- Sita Devi
  - Login: `sita@ruralbank.demo`
  - Password: `Sita@123`
  - UPI ID: `sita@ruralbank`

- Mohan Yadav
  - Login: `mohan@ruralbank.demo`
  - Password: `Mohan@123`
  - UPI ID: `mohan@ruralbank`

### Manager

- Anita Verma
  - Login: `manager@ruralbank.demo`
  - Password: `Admin@123`
  - UPI ID: `manager@ruralbank`

## Backend Data File

The seeded and live data is stored in:

- `backend/rural_banking.json`

## AWS Readiness Notes

- Set frontend environment variable `VITE_API_BASE_URL` to your deployed backend URL, for example `https://api.yourdomain.com/api`
- Set backend environment variable `CLIENT_ORIGIN` to your deployed frontend URL, for example `https://main.yourapp.amplifyapp.com`
- For a real cloud deployment, the current JSON file database is fine for testing but not ideal for production scaling. A managed database such as Amazon RDS PostgreSQL is the better next step.

## Main Features

- New user registration with auto-created savings account
- UPI transfer by UPI ID
- Cash deposit and withdrawal
- Loan request history and status tracking
- Manager dashboard with:
  - customer list
  - recent transactions
  - pending and reviewed loans
  - approve/reject workflow with remarks
