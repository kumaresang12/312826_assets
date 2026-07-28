import { useState, useEffect, useCallback } from "react";
import { Routes, Route, Navigate, Link, useLocation, useNavigate } from "react-router-dom";
import { Package, LayoutDashboard, User, LogOut, X, Menu } from "lucide-react";
import { getAccessToken, getProfile, logout, clearTokens } from "./api-client";
import type { User as UserType } from "./types";
import Landing from "./components/Landing";
import Login from "./components/Login";
import Register from "./components/Register";
import Dashboard from "./components/Dashboard";
import Profile from "./components/Profile";

interface Toast {
  id: number;
  message: string;
  type: "success" | "error";
}

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [user, setUser] = useState<UserType | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const showToast = useCallback((message: string, type: "success" | "error") => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  }, []);

  const removeToast = (id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const checkAuth = useCallback(async () => {
    const token = getAccessToken();
    if (!token) {
      setIsAuthenticated(false);
      setUser(null);
      return;
    }

    try {
      const userData = await getProfile();
      setUser(userData);
      setIsAuthenticated(true);
    } catch {
      clearTokens();
      setIsAuthenticated(false);
      setUser(null);
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const handleLoginSuccess = async () => {
    await checkAuth();
    showToast("Welcome back!", "success");
  };

  const handleRegisterSuccess = async () => {
    await checkAuth();
    showToast("Account created successfully!", "success");
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      // Clear tokens even if logout fails
      clearTokens();
    }
    setIsAuthenticated(false);
    setUser(null);
    navigate("/");
    showToast("You have been logged out", "success");
  };

  const handleProfileUpdate = (updatedUser: UserType) => {
    setUser(updatedUser);
    showToast("Profile updated successfully", "success");
  };

  // Close sidebar on navigation (mobile)
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  // Loading state
  if (isAuthenticated === null) {
    return (
      <div className="app-container" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div className="spinner" />
      </div>
    );
  }

  // Public routes
  if (!isAuthenticated) {
    return (
      <>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login onLoginSuccess={handleLoginSuccess} />} />
          <Route path="/register" element={<Register onRegisterSuccess={handleRegisterSuccess} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>

        {/* Toast notifications */}
        <div className="toast-container">
          {toasts.map((toast) => (
            <div key={toast.id} className={`toast ${toast.type}`}>
              <span className="toast-message">{toast.message}</span>
              <button className="toast-close" onClick={() => removeToast(toast.id)}>
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
      </>
    );
  }

  // Authenticated layout
  return (
    <div className="app-layout">
      {/* Mobile menu button */}
      <button
        className="btn btn-ghost"
        onClick={() => setSidebarOpen(!sidebarOpen)}
        style={{
          position: "fixed",
          top: "var(--space-4)",
          left: "var(--space-4)",
          zIndex: 150,
          display: "none",
        }}
        aria-label="Toggle menu"
      >
        <Menu size={24} />
      </button>

      {/* Sidebar */}
      <aside className={`app-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-brand">
          <h1>
            <Package size={24} />
            Item Manager
          </h1>
        </div>

        <nav className="sidebar-nav">
          <Link
            to="/dashboard"
            className={`sidebar-nav-item ${location.pathname === "/dashboard" ? "active" : ""}`}
          >
            <LayoutDashboard size={20} />
            Dashboard
          </Link>
          <Link
            to="/profile"
            className={`sidebar-nav-item ${location.pathname === "/profile" ? "active" : ""}`}
          >
            <User size={20} />
            Profile
          </Link>
        </nav>

        <div className="sidebar-footer">
          <button className="sidebar-nav-item" onClick={handleLogout} style={{ width: "100%", border: "none", background: "none", cursor: "pointer", textAlign: "left" }}>
            <LogOut size={20} />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="app-main">
        <header className="app-header">
          <div style={{ display: "flex", alignItems: "center", gap: "var(--space-4)" }}>
            <button
              className="btn btn-ghost"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              style={{ display: "none" }}
              aria-label="Toggle menu"
            >
              <Menu size={24} />
            </button>
            <h2 style={{ fontSize: "var(--font-size-lg)", fontWeight: "var(--font-weight-semibold)", color: "var(--color-gray-900)" }}>
              {location.pathname === "/dashboard" && "Dashboard"}
              {location.pathname === "/profile" && "Profile Settings"}
            </h2>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "var(--space-3)" }}>
            <span style={{ fontSize: "var(--font-size-sm)", color: "var(--color-gray-600)" }}>
              {user?.name || user?.email}
            </span>
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "var(--radius-full)",
                backgroundColor: "var(--color-primary-100)",
                color: "var(--color-primary-700)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: "var(--font-weight-semibold)",
                fontSize: "var(--font-size-sm)",
              }}
            >
              {(user?.name || user?.email || "U").charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <div className="app-content">
          <Routes>
            <Route path="/dashboard" element={<Dashboard onShowToast={showToast} />} />
            <Route path="/profile" element={<Profile user={user} onUpdate={handleProfileUpdate} onShowToast={showToast} onLogout={handleLogout} />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </div>
      </main>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0, 0, 0, 0.5)",
            zIndex: 99,
            display: "none",
          }}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Toast notifications */}
      <div className="toast-container">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast ${toast.type}`}>
            <span className="toast-message">{toast.message}</span>
            <button className="toast-close" onClick={() => removeToast(toast.id)}>
              <X size={16} />
            </button>
          </div>
        ))}
      </div>

      {/* Mobile responsive styles */}
      <style>{`
        @media (max-width: 768px) {
          .app-header button[aria-label="Toggle menu"] {
            display: flex !important;
          }
          .app-sidebar {
            transform: translateX(-100%);
            transition: transform 0.3s ease;
          }
          .app-sidebar.open {
            transform: translateX(0);
          }
          .app-main {
            margin-left: 0;
          }
          .app-layout > div[style*="position: fixed"][style*="zIndex: 99"] {
            display: block !important;
          }
        }
      `}</style>
    </div>
  );
}

export default App;
