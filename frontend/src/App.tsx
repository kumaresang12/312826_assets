import { Routes, Route, Navigate } from "react-router-dom";
import { useState, useEffect, createContext, useContext } from "react";
import type { User } from "./types";
import { getMe } from "./api-client";
import LoginPage from "./components/LoginPage";
import TeacherLayout from "./components/TeacherLayout";
import AdminLayout from "./components/AdminLayout";
import TeacherAttendance from "./components/TeacherAttendance";
import AdminDashboard from "./components/AdminDashboard";
import AdminStudents from "./components/AdminStudents";
import AdminClasses from "./components/AdminClasses";

// Auth Context
interface AuthContextType {
  user: User | null;
  setUser: (user: User | null) => void;
  token: string | null;
  setToken: (token: string | null) => void;
  loading: boolean;
}

export const AuthContext = createContext<AuthContextType>({
  user: null,
  setUser: () => {},
  token: null,
  setToken: () => {},
  loading: true,
});

export function useAuth() {
  return useContext(AuthContext);
}

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(
    localStorage.getItem("auth_token")
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function checkAuth() {
      const savedToken = localStorage.getItem("auth_token");
      if (savedToken) {
        try {
          const response = await getMe();
          if (response.success && response.data) {
            setUser(response.data);
            setToken(savedToken);
          } else {
            localStorage.removeItem("auth_token");
            setToken(null);
          }
        } catch {
          localStorage.removeItem("auth_token");
          setToken(null);
        }
      }
      setLoading(false);
    }
    checkAuth();
  }, []);

  const handleSetToken = (newToken: string | null) => {
    if (newToken) {
      localStorage.setItem("auth_token", newToken);
    } else {
      localStorage.removeItem("auth_token");
    }
    setToken(newToken);
  };

  if (loading) {
    return (
      <div className="login-page">
        <div className="spinner" style={{ width: 40, height: 40 }} />
      </div>
    );
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        token,
        setToken: handleSetToken,
        loading,
      }}
    >
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        {/* Teacher Routes */}
        <Route
          path="/teacher/*"
          element={
            user?.role === "teacher" ? (
              <TeacherLayout />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        >
          <Route index element={<TeacherAttendance />} />
          <Route path="attendance" element={<TeacherAttendance />} />
        </Route>

        {/* Admin Routes */}
        <Route
          path="/admin/*"
          element={
            user?.role === "admin" ? (
              <AdminLayout />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="students" element={<AdminStudents />} />
          <Route path="classes" element={<AdminClasses />} />
        </Route>

        {/* Default redirect */}
        <Route
          path="*"
          element={
            user ? (
              <Navigate
                to={user.role === "admin" ? "/admin" : "/teacher"}
                replace
              />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
      </Routes>
    </AuthContext.Provider>
  );
}

export default App;
