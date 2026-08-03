import { useState, useEffect } from "react";
import { Routes, Route, Link, useLocation, Navigate } from "react-router-dom";
import {
  DollarSign,
  LayoutDashboard,
  Receipt,
  RefreshCw,
  Bell,
  BarChart3,
  LogOut,
} from "lucide-react";
import { getAuthToken, setAuthToken, logout as apiLogout } from "./api-client";
import type { User, Expense } from "./types";

// Components
import Login from "./components/Login";
import Register from "./components/Register";
import Dashboard from "./components/Dashboard";
import ExpenseList from "./components/ExpenseList";
import ExpenseModal from "./components/ExpenseModal";
import RecurringExpenses from "./components/RecurringExpenses";
import Reminders from "./components/Reminders";
import Analytics from "./components/Analytics";

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [expenseModal, setExpenseModal] = useState<{
    open: boolean;
    expense: Expense | null;
  }>({ open: false, expense: null });
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => {
    // Check for existing auth token
    const token = getAuthToken();
    if (token) {
      // For demo purposes, we'll assume the token is valid
      // In a real app, you'd validate the token with the backend
      setUser({
        id: "demo",
        email: localStorage.getItem("user_email") || "user@example.com",
        status: "active",
      });
    }
    setLoading(false);
  }, []);

  const handleLogin = (loggedInUser: User) => {
    setUser(loggedInUser);
    localStorage.setItem("user_email", loggedInUser.email);
  };

  const handleLogout = async () => {
    try {
      await apiLogout();
    } catch (error) {
      // Ignore logout errors, clear local state anyway
    }
    setUser(null);
    setAuthToken(null);
    localStorage.removeItem("user_email");
  };

  const openAddExpense = () => {
    setExpenseModal({ open: true, expense: null });
  };

  const openEditExpense = (expense: Expense) => {
    setExpenseModal({ open: true, expense });
  };

  const closeExpenseModal = () => {
    setExpenseModal({ open: false, expense: null });
  };

  const handleExpenseSaved = () => {
    closeExpenseModal();
    setRefreshTrigger((prev) => prev + 1);
  };

  if (loading) {
    return (
      <div className="loading" style={{ minHeight: "100vh" }}>
        <div className="spinner" />
      </div>
    );
  }

  // Show auth pages if not logged in
  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login onLogin={handleLogin} />} />
        <Route path="/register" element={<Register />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <div className="app-layout">
      <Sidebar user={user} onLogout={handleLogout} />
      <main className="main-content">
        <Routes>
          <Route
            path="/"
            element={<Dashboard onAddExpense={openAddExpense} />}
          />
          <Route
            path="/expenses"
            element={
              <ExpenseList
                onAddExpense={openAddExpense}
                onEditExpense={openEditExpense}
                refreshTrigger={refreshTrigger}
              />
            }
          />
          <Route path="/recurring" element={<RecurringExpenses />} />
          <Route path="/reminders" element={<Reminders />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* Expense Modal */}
      {expenseModal.open && (
        <ExpenseModal
          expense={expenseModal.expense}
          onClose={closeExpenseModal}
          onSave={handleExpenseSaved}
        />
      )}
    </div>
  );
}

// Sidebar Component
interface SidebarProps {
  user: User;
  onLogout: () => void;
}

function Sidebar({ user, onLogout }: SidebarProps) {
  const location = useLocation();

  const navItems = [
    { path: "/", icon: LayoutDashboard, label: "Dashboard" },
    { path: "/expenses", icon: Receipt, label: "Expenses" },
    { path: "/recurring", icon: RefreshCw, label: "Recurring" },
    { path: "/reminders", icon: Bell, label: "Reminders" },
    { path: "/analytics", icon: BarChart3, label: "Analytics" },
  ];

  const isActive = (path: string) => {
    if (path === "/") {
      return location.pathname === "/";
    }
    return location.pathname.startsWith(path);
  };

  const getUserInitial = () => {
    return user.email.charAt(0).toUpperCase();
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <Link to="/" className="logo">
          <div className="logo-icon">
            <DollarSign size={20} />
          </div>
          <span className="logo-text">Expense Tracker</span>
        </Link>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section">
          <div className="nav-section-title">Menu</div>
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-link ${isActive(item.path) ? "active" : ""}`}
            >
              <item.icon size={20} />
              {item.label}
            </Link>
          ))}
        </div>
      </nav>

      <div className="sidebar-footer">
        <div className="user-info">
          <div className="user-avatar">{getUserInitial()}</div>
          <div className="user-details">
            <div className="user-email">{user.email}</div>
          </div>
        </div>
        <button
          className="btn btn-ghost"
          onClick={onLogout}
          style={{
            width: "100%",
            marginTop: "var(--spacing-2)",
            justifyContent: "flex-start",
            color: "var(--color-gray-600)",
          }}
        >
          <LogOut size={18} />
          Sign Out
        </button>
      </div>
    </aside>
  );
}

export default App;
