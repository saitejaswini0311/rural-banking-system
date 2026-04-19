import { useEffect, useState } from "react";
import { apiRequest, clearSession, getStoredSession, saveSession } from "./api";

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(Number(value || 0));

const formatDate = (value) =>
  new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));

const demoAccounts = [
  {
    role: "Customer",
    name: "Ramesh Sharma",
    login: "ramesh@ruralbank.demo",
    password: "Ramesh@123",
    upiId: "ramesh@ruralbank"
  },
  {
    role: "Customer",
    name: "Sita Devi",
    login: "sita@ruralbank.demo",
    password: "Sita@123",
    upiId: "sita@ruralbank"
  },
  {
    role: "Customer",
    name: "Mohan Yadav",
    login: "mohan@ruralbank.demo",
    password: "Mohan@123",
    upiId: "mohan@ruralbank"
  },
  {
    role: "Admin",
    name: "Anita Verma",
    login: "manager@ruralbank.demo",
    password: "Admin@123",
    upiId: "manager@ruralbank"
  }
];

const initialRegister = {
  fullName: "",
  email: "",
  phone: "",
  password: "",
  upiId: "",
  village: "",
  district: "",
  state: ""
};

const initialAction = {
  depositAmount: "",
  withdrawAmount: "",
  transferUpiId: "",
  transferAmount: "",
  transferNote: "",
  loanAmount: "",
  loanPurpose: "",
  loanTermMonths: ""
};

function App() {
  const [mode, setMode] = useState("login");
  const [session, setSession] = useState(getStoredSession());
  const [loginForm, setLoginForm] = useState({ emailOrPhone: "", password: "" });
  const [registerForm, setRegisterForm] = useState(initialRegister);
  const [actionForm, setActionForm] = useState(initialAction);
  const [adminReview, setAdminReview] = useState({});
  const [dashboard, setDashboard] = useState(null);
  const [adminData, setAdminData] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!session?.token) {
      return;
    }
    refreshData(session.user.role);
  }, [session?.token]);

  const setFlash = (nextMessage, nextError = "") => {
    setMessage(nextMessage);
    setError(nextError);
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setLoading(true);
    setFlash("", "");
    try {
      const data = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify(loginForm)
      });
      const nextSession = { token: data.token, user: data.user };
      setSession(nextSession);
      saveSession(nextSession);
      setFlash("Welcome back.");
    } catch (err) {
      setFlash("", err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    setLoading(true);
    setFlash("", "");
    try {
      const data = await apiRequest("/auth/register", {
        method: "POST",
        body: JSON.stringify(registerForm)
      });
      const nextSession = { token: data.token, user: data.user };
      setSession(nextSession);
      saveSession(nextSession);
      setRegisterForm(initialRegister);
      setFlash("New account created successfully.");
    } catch (err) {
      setFlash("", err.message);
    } finally {
      setLoading(false);
    }
  };

  const refreshData = async (role = session?.user?.role) => {
    if (!role) {
      return;
    }

    setLoading(true);
    try {
      if (role === "admin") {
        const data = await apiRequest("/admin/summary");
        setAdminData(data);
      } else {
        const data = await apiRequest("/customer/dashboard");
        setDashboard(data);
      }
    } catch (err) {
      setFlash("", err.message);
      if (err.message.toLowerCase().includes("token")) {
        handleLogout();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    clearSession();
    setSession(null);
    setDashboard(null);
    setAdminData(null);
    setMode("login");
    setFlash("Logged out successfully.");
  };

  const runCustomerAction = async (path, body, successText, resetFields = []) => {
    setLoading(true);
    setFlash("", "");
    try {
      await apiRequest(path, {
        method: "POST",
        body: JSON.stringify(body)
      });
      setActionForm((current) => {
        const next = { ...current };
        resetFields.forEach((field) => {
          next[field] = "";
        });
        return next;
      });
      setFlash(successText);
      await refreshData("customer");
    } catch (err) {
      setFlash("", err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLoanReview = async (loanId, status) => {
    setLoading(true);
    setFlash("", "");
    try {
      await apiRequest(`/admin/loans/${loanId}`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          remarks: adminReview[loanId] || `${status} by manager`
        })
      });
      setFlash(`Loan ${status.toLowerCase()} successfully.`);
      await refreshData("admin");
    } catch (err) {
      setFlash("", err.message);
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = (account) => {
    setMode("login");
    setLoginForm({
      emailOrPhone: account.login,
      password: account.password
    });
  };

  if (session?.user?.role === "admin") {
    return (
      <Shell title="Rural Bank Manager Dashboard" subtitle="Monitor customers, transactions, and loan requests in one place.">
        <TopBar session={session} onRefresh={() => refreshData("admin")} onLogout={handleLogout} />
        <Notice message={message} error={error} />
        {adminData && <AdminView data={adminData} loading={loading} adminReview={adminReview} setAdminReview={setAdminReview} onLoanReview={handleLoanReview} />}
      </Shell>
    );
  }

  if (session?.user?.role === "customer") {
    return (
      <Shell title="Gram Seva Rural Bank" subtitle="Simple village banking for savings, UPI transfer, cash services, and loan requests.">
        <TopBar session={session} onRefresh={() => refreshData("customer")} onLogout={handleLogout} />
        <Notice message={message} error={error} />
        {dashboard && (
          <CustomerView
            dashboard={dashboard}
            actionForm={actionForm}
            setActionForm={setActionForm}
            loading={loading}
            onDeposit={() =>
              runCustomerAction(
                "/customer/deposit",
                { amount: actionForm.depositAmount, note: "Cash deposit from branch" },
                "Deposit recorded.",
                ["depositAmount"]
              )
            }
            onWithdraw={() =>
              runCustomerAction(
                "/customer/withdraw",
                { amount: actionForm.withdrawAmount, note: "Cash withdrawal from branch" },
                "Withdrawal completed.",
                ["withdrawAmount"]
              )
            }
            onTransfer={() =>
              runCustomerAction(
                "/customer/transfer",
                {
                  upiId: actionForm.transferUpiId,
                  amount: actionForm.transferAmount,
                  note: actionForm.transferNote || "UPI transfer"
                },
                "Transfer completed.",
                ["transferUpiId", "transferAmount", "transferNote"]
              )
            }
            onLoan={() =>
              runCustomerAction(
                "/customer/loan-requests",
                {
                  requestedAmount: actionForm.loanAmount,
                  purpose: actionForm.loanPurpose,
                  termMonths: actionForm.loanTermMonths
                },
                "Loan request submitted.",
                ["loanAmount", "loanPurpose", "loanTermMonths"]
              )
            }
          />
        )}
      </Shell>
    );
  }

  return (
    <Shell title="Rural Banking System" subtitle="Build financial access for villagers with digital accounts, UPI transfers, and faster loan processing.">
      <Notice message={message} error={error} />
      <div className="landing-grid">
        <section className="panel hero-card">
          <span className="eyebrow">Inclusive Banking</span>
          <h1>Bank accounts, UPI transfers, and rural loan support in one simple app.</h1>
          <p>
            Customers can open savings accounts, deposit or withdraw money, transfer funds using a UPI ID,
            and apply for loans. Managers get a live operations dashboard to review everything.
          </p>
          <div className="hero-metrics">
            <MetricCard label="Account opening" value="Instant" />
            <MetricCard label="UPI transfer flow" value="Live" />
            <MetricCard label="Loan approval" value="Manager controlled" />
          </div>
        </section>

        <section className="panel auth-card">
          <div className="auth-switch">
            <button className={mode === "login" ? "active" : ""} onClick={() => setMode("login")}>Login</button>
            <button className={mode === "register" ? "active" : ""} onClick={() => setMode("register")}>Open Account</button>
          </div>

          {mode === "login" ? (
            <form className="form-grid" onSubmit={handleLogin}>
              <h2>Login to your account</h2>
              <input
                placeholder="Email or phone"
                value={loginForm.emailOrPhone}
                onChange={(event) => setLoginForm({ ...loginForm, emailOrPhone: event.target.value })}
              />
              <input
                type="password"
                placeholder="Password"
                value={loginForm.password}
                onChange={(event) => setLoginForm({ ...loginForm, password: event.target.value })}
              />
              <button type="submit" className="primary-btn" disabled={loading}>
                {loading ? "Please wait..." : "Login"}
              </button>
            </form>
          ) : (
            <form className="form-grid" onSubmit={handleRegister}>
              <h2>Create a new account</h2>
              <div className="two-col">
                <input placeholder="Full name" value={registerForm.fullName} onChange={(event) => setRegisterForm({ ...registerForm, fullName: event.target.value })} />
                <input placeholder="Phone number" value={registerForm.phone} onChange={(event) => setRegisterForm({ ...registerForm, phone: event.target.value })} />
              </div>
              <div className="two-col">
                <input placeholder="Email address" value={registerForm.email} onChange={(event) => setRegisterForm({ ...registerForm, email: event.target.value })} />
                <input placeholder="UPI ID" value={registerForm.upiId} onChange={(event) => setRegisterForm({ ...registerForm, upiId: event.target.value })} />
              </div>
              <input type="password" placeholder="Password" value={registerForm.password} onChange={(event) => setRegisterForm({ ...registerForm, password: event.target.value })} />
              <div className="two-col">
                <input placeholder="Village" value={registerForm.village} onChange={(event) => setRegisterForm({ ...registerForm, village: event.target.value })} />
                <input placeholder="District" value={registerForm.district} onChange={(event) => setRegisterForm({ ...registerForm, district: event.target.value })} />
              </div>
              <input placeholder="State" value={registerForm.state} onChange={(event) => setRegisterForm({ ...registerForm, state: event.target.value })} />
              <button type="submit" className="primary-btn" disabled={loading}>
                {loading ? "Creating..." : "Create Account"}
              </button>
            </form>
          )}
        </section>
      </div>

      <section className="panel demo-card">
        <div className="section-head">
          <div>
            <span className="eyebrow">Demo Access</span>
            <h2>Seeded accounts for testing</h2>
          </div>
        </div>
        <div className="demo-grid">
          {demoAccounts.map((account) => (
            <div className="demo-item" key={account.login}>
              <p className="demo-role">{account.role}</p>
              <h3>{account.name}</h3>
              <p>{account.login}</p>
              <p>Password: {account.password}</p>
              <p>UPI: {account.upiId}</p>
              <button onClick={() => quickLogin(account)} className="ghost-btn">Use this login</button>
            </div>
          ))}
        </div>
      </section>
    </Shell>
  );
}

function Shell({ title, subtitle, children }) {
  return (
    <div className="app-shell">
      <div className="background-orb orb-one" />
      <div className="background-orb orb-two" />
      <main className="container">
        <header className="page-header">
          <span className="eyebrow">Digital Rural Finance</span>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </header>
        {children}
      </main>
    </div>
  );
}

function TopBar({ session, onRefresh, onLogout }) {
  return (
    <div className="top-bar panel">
      <div>
        <p className="top-bar-name">{session.user.fullName}</p>
        <p className="top-bar-subtitle">{session.user.role === "admin" ? "Branch Manager" : `${session.user.upiId} | ${session.user.account.accountNumber}`}</p>
      </div>
      <div className="top-bar-actions">
        <button className="ghost-btn" onClick={onRefresh}>Refresh</button>
        <button className="primary-btn" onClick={onLogout}>Logout</button>
      </div>
    </div>
  );
}

function Notice({ message, error }) {
  if (!message && !error) {
    return null;
  }

  return <div className={`notice ${error ? "notice-error" : "notice-success"}`}>{error || message}</div>;
}

function MetricCard({ label, value }) {
  return (
    <div className="metric-card">
      <p>{label}</p>
      <h3>{value}</h3>
    </div>
  );
}

function CustomerView({ dashboard, actionForm, setActionForm, loading, onDeposit, onWithdraw, onTransfer, onLoan }) {
  const { profile, transactions, loans, stats } = dashboard;
  return (
    <div className="dashboard-grid">
      <section className="panel summary-card">
        <div className="section-head">
          <div>
            <span className="eyebrow">My Account</span>
            <h2>{profile.fullName}</h2>
          </div>
          <div className="balance-pill">{currency(profile.balance)}</div>
        </div>
        <div className="summary-grid">
          <MetricCard label="Account Number" value={profile.accountNumber} />
          <MetricCard label="UPI ID" value={profile.upiId} />
          <MetricCard label="Village" value={profile.village || "Not set"} />
          <MetricCard label="Pending Loans" value={stats.pendingLoans} />
        </div>
      </section>

      <section className="panel actions-card">
        <div className="section-head">
          <div>
            <span className="eyebrow">Quick Banking</span>
            <h2>Make a transaction</h2>
          </div>
        </div>
        <div className="action-grid">
          <div className="mini-panel">
            <h3>Deposit</h3>
            <input
              placeholder="Amount"
              value={actionForm.depositAmount}
              onChange={(event) => setActionForm({ ...actionForm, depositAmount: event.target.value })}
            />
            <button className="primary-btn" disabled={loading} onClick={onDeposit}>Deposit Money</button>
          </div>
          <div className="mini-panel">
            <h3>Withdraw</h3>
            <input
              placeholder="Amount"
              value={actionForm.withdrawAmount}
              onChange={(event) => setActionForm({ ...actionForm, withdrawAmount: event.target.value })}
            />
            <button className="primary-btn" disabled={loading} onClick={onWithdraw}>Withdraw Money</button>
          </div>
          <div className="mini-panel full-span">
            <h3>Transfer with UPI ID</h3>
            <div className="three-col">
              <input
                placeholder="Recipient UPI ID"
                value={actionForm.transferUpiId}
                onChange={(event) => setActionForm({ ...actionForm, transferUpiId: event.target.value })}
              />
              <input
                placeholder="Amount"
                value={actionForm.transferAmount}
                onChange={(event) => setActionForm({ ...actionForm, transferAmount: event.target.value })}
              />
              <input
                placeholder="Note"
                value={actionForm.transferNote}
                onChange={(event) => setActionForm({ ...actionForm, transferNote: event.target.value })}
              />
            </div>
            <button className="primary-btn" disabled={loading} onClick={onTransfer}>Send with UPI</button>
          </div>
        </div>
      </section>

      <section className="panel loan-card">
        <div className="section-head">
          <div>
            <span className="eyebrow">Loan Support</span>
            <h2>Apply for a rural loan</h2>
          </div>
        </div>
        <div className="three-col">
          <input
            placeholder="Requested amount"
            value={actionForm.loanAmount}
            onChange={(event) => setActionForm({ ...actionForm, loanAmount: event.target.value })}
          />
          <input
            placeholder="Purpose"
            value={actionForm.loanPurpose}
            onChange={(event) => setActionForm({ ...actionForm, loanPurpose: event.target.value })}
          />
          <input
            placeholder="Term in months"
            value={actionForm.loanTermMonths}
            onChange={(event) => setActionForm({ ...actionForm, loanTermMonths: event.target.value })}
          />
        </div>
        <button className="primary-btn" disabled={loading} onClick={onLoan}>Submit Loan Request</button>
      </section>

      <section className="panel">
        <div className="section-head">
          <div>
            <span className="eyebrow">Activity</span>
            <h2>Recent transactions</h2>
          </div>
        </div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Type</th>
                <th>Amount</th>
                <th>Direction</th>
                <th>Counterparty</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((item) => (
                <tr key={item.reference}>
                  <td>{item.type}</td>
                  <td>{currency(item.amount)}</td>
                  <td className={item.direction === "credit" ? "text-green" : "text-red"}>{item.direction}</td>
                  <td>{item.counterparty_name || "-"}</td>
                  <td>{formatDate(item.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <div className="section-head">
          <div>
            <span className="eyebrow">Loan History</span>
            <h2>Submitted requests</h2>
          </div>
        </div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Amount</th>
                <th>Purpose</th>
                <th>Term</th>
                <th>Status</th>
                <th>Remarks</th>
              </tr>
            </thead>
            <tbody>
              {loans.map((loan) => (
                <tr key={loan.id}>
                  <td>{currency(loan.requested_amount)}</td>
                  <td>{loan.purpose}</td>
                  <td>{loan.term_months} months</td>
                  <td>{loan.status}</td>
                  <td>{loan.remarks || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function AdminView({ data, loading, adminReview, setAdminReview, onLoanReview }) {
  const { metrics, accounts, transactions, loans } = data;

  return (
    <div className="dashboard-grid">
      <section className="panel summary-card">
        <div className="section-head">
          <div>
            <span className="eyebrow">Branch Snapshot</span>
            <h2>Manager overview</h2>
          </div>
        </div>
        <div className="summary-grid">
          <MetricCard label="Customers" value={metrics.totalCustomers} />
          <MetricCard label="Deposits held" value={currency(metrics.totalDeposits)} />
          <MetricCard label="Logged transactions" value={metrics.totalTransactions} />
          <MetricCard label="Pending loans" value={metrics.pendingLoans} />
        </div>
      </section>

      <section className="panel">
        <div className="section-head">
          <div>
            <span className="eyebrow">Loan Desk</span>
            <h2>Review loan requests</h2>
          </div>
        </div>
        <div className="loan-review-grid">
          {loans.map((loan) => (
            <div className="mini-panel" key={loan.id}>
              <div className="loan-header">
                <div>
                  <h3>{loan.full_name}</h3>
                  <p>{loan.upi_id}</p>
                </div>
                <span className={`status-pill status-${loan.status.toLowerCase()}`}>{loan.status}</span>
              </div>
              <p><strong>Amount:</strong> {currency(loan.requested_amount)}</p>
              <p><strong>Purpose:</strong> {loan.purpose}</p>
              <p><strong>Term:</strong> {loan.term_months} months</p>
              <textarea
                placeholder="Manager remarks"
                value={adminReview[loan.id] || loan.remarks || ""}
                onChange={(event) => setAdminReview({ ...adminReview, [loan.id]: event.target.value })}
              />
              <div className="button-row">
                <button className="primary-btn" disabled={loading || loan.status !== "Pending"} onClick={() => onLoanReview(loan.id, "Approved")}>Approve</button>
                <button className="danger-btn" disabled={loading || loan.status !== "Pending"} onClick={() => onLoanReview(loan.id, "Rejected")}>Reject</button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <div className="section-head">
          <div>
            <span className="eyebrow">Accounts</span>
            <h2>Registered customers</h2>
          </div>
        </div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Account</th>
                <th>UPI ID</th>
                <th>Location</th>
                <th>Balance</th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((account) => (
                <tr key={account.account_number}>
                  <td>{account.full_name}</td>
                  <td>{account.account_number}</td>
                  <td>{account.upi_id}</td>
                  <td>{[account.village, account.district, account.state].filter(Boolean).join(", ")}</td>
                  <td>{currency(account.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <div className="section-head">
          <div>
            <span className="eyebrow">Transactions</span>
            <h2>Recent system activity</h2>
          </div>
        </div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Customer</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Direction</th>
                <th>Counterparty</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((item) => (
                <tr key={`${item.reference}-${item.id}`}>
                  <td>{item.full_name}</td>
                  <td>{item.type}</td>
                  <td>{currency(item.amount)}</td>
                  <td className={item.direction === "credit" ? "text-green" : "text-red"}>{item.direction}</td>
                  <td>{item.counterparty_name || "-"}</td>
                  <td>{formatDate(item.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default App;
