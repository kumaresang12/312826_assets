import { useState, useEffect, createContext, useContext, ReactNode } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import LoginScreen from "./components/LoginScreen";
import Layout from "./components/Layout";
import Dashboard from "./components/Dashboard";
import NewRequestScreen from "./components/NewRequestScreen";
import AllRequestsScreen from "./components/AllRequestsScreen";
import RequestDetailScreen from "./components/RequestDetailScreen";
import ReportsScreen from "./components/ReportsScreen";
import SettingsScreen from "./components/SettingsScreen";
import type { User, UserRole } from "./types";

// ==================
// Auth Context
// ==================

interface AuthContextType {
  user: User | null;
  login: (user: User, token: string) => void;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load user from localStorage on mount
  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    const storedToken = localStorage.getItem("token");

    if (storedUser && storedToken) {
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        localStorage.removeItem("user");
        localStorage.removeItem("token");
      }
    }

    setIsLoading(false);
  }, []);

  const login = (user: User, token: string) => {
    setUser(user);
    localStorage.setItem("user", JSON.stringify(user));
    localStorage.setItem("token", token);
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("user");
    localStorage.removeItem("token");
  };

  if (isLoading) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "100vh",
          background: "var(--bg-secondary)",
        }}
      >
        <span className="loading-spinner" style={{ width: 32, height: 32 }} />
      </div>
    );
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// ==================
// Protected Route Component
// ==================

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: UserRole[];
}

function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

// ==================
// Page Title Hook
// ==================

function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title} | Service Request Tracker`;
  }, [title]);

  return title;
}

// ==================
// Page Components with Layout
// ==================

function DashboardPage() {
  const { user, logout } = useAuth();
  const title = usePageTitle("Dashboard");

  if (!user) return null;

  return (
    <Layout title={title} user={user} onLogout={logout}>
      <Dashboard user={user} />
    </Layout>
  );
}

function NewRequestPage() {
  const { user, logout } = useAuth();
  const title = usePageTitle("New Request");

  if (!user) return null;

  return (
    <Layout title={title} user={user} onLogout={logout}>
      <NewRequestScreen user={user} />
    </Layout>
  );
}

function AllRequestsPage() {
  const { user, logout } = useAuth();
  const title = usePageTitle("All Requests");

  if (!user) return null;

  return (
    <Layout title={title} user={user} onLogout={logout}>
      <AllRequestsScreen user={user} />
    </Layout>
  );
}

function RequestDetailPage() {
  const { user, logout } = useAuth();
  const title = usePageTitle("Request Details");

  if (!user) return null;

  return (
    <Layout title={title} user={user} onLogout={logout}>
      <RequestDetailScreen user={user} />
    </Layout>
  );
}

function ReportsPage() {
  const { user, logout } = useAuth();
  const title = usePageTitle("Reports");

  if (!user) return null;

  return (
    <Layout title={title} user={user} onLogout={logout}>
      <ReportsScreen user={user} />
    </Layout>
  );
}

function SettingsPage() {
  const { user, logout } = useAuth();
  const title = usePageTitle("Settings");

  if (!user) return null;

  return (
    <Layout title={title} user={user} onLogout={logout}>
      <SettingsScreen user={user} />
    </Layout>
  );
}

// ==================
// Login Page
// ==================

function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const location = useLocation();

  useEffect(() => {
    document.title = "Login | Service Request Tracker";
  }, []);

  if (isAuthenticated) {
    const from = (location.state as { from?: Location })?.from?.pathname || "/";
    return <Navigate to={from} replace />;
  }

  return <LoginScreen onLogin={login} />;
}

// ==================
// Main App Component
// ==================

export default function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, "");

  return (
    <BrowserRouter basename={basename}>
      <AuthProvider>
        <Routes>
          {/* Public route */}
          <Route path="/login" element={<LoginPage />} />

          {/* Protected routes */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/new-request"
            element={
              <ProtectedRoute>
                <NewRequestPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/requests"
            element={
              <ProtectedRoute>
                <AllRequestsPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/requests/:requestId"
            element={
              <ProtectedRoute>
                <RequestDetailPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/reports"
            element={
              <ProtectedRoute allowedRoles={["agent", "admin"]}>
                <ReportsPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/settings"
            element={
              <ProtectedRoute>
                <SettingsPage />
              </ProtectedRoute>
            }
          />

          {/* Catch-all redirect to dashboard */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
