import { useState, useEffect } from "react";
import { Routes, Route, useLocation, Navigate } from "react-router-dom";
import { User } from "./types";

// Components
import Login from "./components/Login";
import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import Dashboard from "./components/Dashboard";
import NewRequest from "./components/NewRequest";
import RequestsList from "./components/RequestsList";
import RequestDetail from "./components/RequestDetail";
import Reports from "./components/Reports";
import Settings from "./components/Settings";

// Page title mapping
const PAGE_TITLES: Record<string, string> = {
  "/": "Dashboard",
  "/new-request": "New Request",
  "/requests": "All Requests",
  "/my-requests": "My Requests",
  "/reports": "Reports",
  "/settings": "Settings",
};

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const location = useLocation();

  // Check for existing session on mount
  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    const storedToken = localStorage.getItem("token");

    if (storedUser && storedToken) {
      try {
        setUser(JSON.parse(storedUser));
        setToken(storedToken);
      } catch (e) {
        localStorage.removeItem("user");
        localStorage.removeItem("token");
      }
    }
    setIsLoading(false);
  }, []);

  const handleLogin = (loggedInUser: User, accessToken: string) => {
    setUser(loggedInUser);
    setToken(accessToken);
    localStorage.setItem("user", JSON.stringify(loggedInUser));
    localStorage.setItem("token", accessToken);
  };

  const handleLogout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem("user");
    localStorage.removeItem("token");
  };

  // Get page title from path
  const getPageTitle = () => {
    const path = location.pathname;
    
    // Handle request detail page
    if (path.startsWith("/requests/") && path !== "/requests") {
      return "Request Details";
    }
    
    return PAGE_TITLES[path] || "IT Service Desk";
  };

  if (isLoading) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "100vh",
        }}
      >
        <div className="loading-spinner" />
      </div>
    );
  }

  // Not authenticated - show login
  if (!user || !token) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="app-layout">
      <Sidebar user={user} onLogout={handleLogout} />
      <main className="main-content">
        <Topbar title={getPageTitle()} user={user} />
        <div className="page-content">
          <Routes>
            {/* Dashboard */}
            <Route path="/" element={<Dashboard user={user} />} />
            
            {/* New Request - accessible to all roles */}
            <Route path="/new-request" element={<NewRequest user={user} />} />
            
            {/* All Requests - agent and admin only */}
            <Route
              path="/requests"
              element={
                user.role === "employee" ? (
                  <Navigate to="/my-requests" replace />
                ) : (
                  <RequestsList user={user} />
                )
              }
            />
            
            {/* My Requests - for employees */}
            <Route
              path="/my-requests"
              element={<RequestsList user={user} myRequestsOnly />}
            />
            
            {/* Request Detail - accessible to all (with permission checks) */}
            <Route path="/requests/:id" element={<RequestDetail user={user} />} />
            
            {/* Reports - admin only */}
            <Route
              path="/reports"
              element={
                user.role === "admin" ? (
                  <Reports user={user} />
                ) : (
                  <Navigate to="/" replace />
                )
              }
            />
            
            {/* Settings - admin only */}
            <Route
              path="/settings"
              element={
                user.role === "admin" ? (
                  <Settings currentUser={user} />
                ) : (
                  <Navigate to="/" replace />
                )
              }
            />
            
            {/* Fallback - redirect to dashboard */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

export default App;
