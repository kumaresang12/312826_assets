import { useState, useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import type { User } from "./types";

// Components
import Login from "./components/Login";
import Layout from "./components/Layout";
import Dashboard from "./components/Dashboard";
import NewRequestForm from "./components/NewRequestForm";
import AllRequests from "./components/AllRequests";
import RequestDetail from "./components/RequestDetail";
import Reports from "./components/Reports";
import Settings from "./components/Settings";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Check for existing session on mount
  useEffect(() => {
    const storedUser = localStorage.getItem("helpdesk_user");
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        localStorage.removeItem("helpdesk_user");
        localStorage.removeItem("helpdesk_token");
      }
    }
    setLoading(false);
  }, []);

  const handleLogin = (loggedInUser: User) => {
    setUser(loggedInUser);
  };

  const handleLogout = () => {
    localStorage.removeItem("helpdesk_user");
    localStorage.removeItem("helpdesk_token");
    setUser(null);
  };

  // Show loading while checking session
  if (loading) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "100vh",
        }}
      >
        <div className="loading-spinner" style={{ width: 32, height: 32 }} />
      </div>
    );
  }

  // Show login if not authenticated
  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  // Authenticated routes
  return (
    <Layout user={user} onLogout={handleLogout}>
      <Routes>
        {/* Dashboard */}
        <Route path="/" element={<Dashboard user={user} />} />

        {/* New Request */}
        <Route path="/new-request" element={<NewRequestForm user={user} />} />

        {/* All Requests */}
        <Route path="/requests" element={<AllRequests user={user} />} />

        {/* Request Detail */}
        <Route path="/requests/:id" element={<RequestDetail user={user} />} />

        {/* Reports - Agent/Admin only */}
        <Route
          path="/reports"
          element={
            user.role === "agent" || user.role === "admin" ? (
              <Reports user={user} />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />

        {/* Settings - Admin only */}
        <Route
          path="/settings"
          element={
            user.role === "admin" ? (
              <Settings user={user} />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />

        {/* Catch-all redirect */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}
