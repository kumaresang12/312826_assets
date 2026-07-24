import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { AppLayout } from "./components/layout";
import { LoginPage } from "./features/auth/LoginPage";
import { DashboardPage } from "./features/dashboard/DashboardPage";
import { AllRequestsPage } from "./features/requests/AllRequestsPage";
import { NewRequestPage } from "./features/requests/NewRequestPage";
import { RequestDetailPage } from "./features/requests/RequestDetailPage";
import { MyRequestsPage } from "./features/my-requests/MyRequestsPage";
import { ReportsPage } from "./features/reports/ReportsPage";
import { SettingsPage } from "./features/settings/SettingsPage";
import { UserRole } from "./types";

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center" style={{ height: "100vh" }}>
        <div className="loading-spinner loading-spinner-lg" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    // Redirect based on role
    if (user.role === "Employee") {
      return <Navigate to="/my-requests" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center" style={{ height: "100vh" }}>
        <div className="loading-spinner loading-spinner-lg" />
      </div>
    );
  }

  if (isAuthenticated) {
    if (user?.role === "Employee") {
      return <Navigate to="/my-requests" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

export default function AppRouter() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        }
      />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        
        <Route path="dashboard" element={<DashboardPage />} />
        
        <Route path="requests" element={
          <ProtectedRoute allowedRoles={["Agent", "Admin"]}>
            <AllRequestsPage />
          </ProtectedRoute>
        } />
        
        <Route path="requests/new" element={<NewRequestPage />} />
        
        <Route path="requests/:id" element={<RequestDetailPage />} />
        
        <Route path="my-requests" element={
          <ProtectedRoute allowedRoles={["Employee"]}>
            <MyRequestsPage />
          </ProtectedRoute>
        } />
        
        <Route path="reports" element={
          <ProtectedRoute allowedRoles={["Admin"]}>
            <ReportsPage />
          </ProtectedRoute>
        } />
        
        <Route path="settings/*" element={
          <ProtectedRoute allowedRoles={["Admin"]}>
            <SettingsPage />
          </ProtectedRoute>
        } />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
