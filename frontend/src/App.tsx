import { useState, useEffect, createContext, useContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import {
  GraduationCap,
  LayoutDashboard,
  LogOut,
} from 'lucide-react';
import { getSession, logout, getToken, clearToken } from './api-client';
import type { Teacher } from './types';

import LoginPage from './components/LoginPage';
import DashboardPage from './components/DashboardPage';
import AttendancePage from './components/AttendancePage';
import AttendanceHistoryPage from './components/AttendanceHistoryPage';

// Auth Context
interface AuthContextType {
  teacher: Teacher | null;
  loading: boolean;
  setTeacher: (teacher: Teacher | null) => void;
}

const AuthContext = createContext<AuthContextType>({
  teacher: null,
  loading: true,
  setTeacher: () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}

// Protected Route Component
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { teacher, loading } = useAuth();

  if (loading) {
    return (
      <div className="loading-page">
        <div className="loading-spinner" />
      </div>
    );
  }

  if (!teacher) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

// Sidebar Component
function Sidebar({ teacher }: { teacher: Teacher }) {
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    clearToken();
    window.location.href = `${import.meta.env.BASE_URL}login`;
  };

  const navItems = [
    { path: '/', label: 'My Classrooms', icon: LayoutDashboard },
  ];

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">
            <GraduationCap size={24} />
          </div>
          <div>
            <div className="sidebar-logo-text">STU Attendance</div>
            <div className="sidebar-logo-subtitle">Student Attendance System</div>
          </div>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section-title">Navigation</div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-item ${isActive ? 'active' : ''}`}
            >
              <Icon size={20} className="nav-item-icon" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div className="user-profile">
          <div className="user-avatar">
            {getInitials(teacher.firstName, teacher.lastName)}
          </div>
          <div className="user-info">
            <div className="user-name">
              {teacher.firstName} {teacher.lastName}
            </div>
            <div className="user-role">Teacher</div>
          </div>
          <button
            className="btn btn-ghost btn-icon"
            onClick={handleLogout}
            title="Log out"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </aside>
  );
}

// Main Layout Component
function MainLayout({ children }: { children: React.ReactNode }) {
  const { teacher } = useAuth();

  if (!teacher) return null;

  return (
    <div className="app-layout">
      <Sidebar teacher={teacher} />
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}

// App Content with routing
function AppContent() {
  const { teacher, loading } = useAuth();

  if (loading) {
    return (
      <div className="loading-page">
        <div className="loading-spinner" />
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={teacher ? <Navigate to="/" replace /> : <LoginPage />}
      />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <MainLayout>
              <DashboardPage />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/classrooms/:classroomId/attendance"
        element={
          <ProtectedRoute>
            <MainLayout>
              <AttendancePage />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/classrooms/:classroomId/history"
        element={
          <ProtectedRoute>
            <MainLayout>
              <AttendanceHistoryPage />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

// Main App Component
export default function App() {
  const [teacher, setTeacher] = useState<Teacher | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkSession = async () => {
      const token = getToken();
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const session = await getSession();
        if (session.success && session.teacher) {
          setTeacher(session.teacher);
        }
      } catch {
        clearToken();
      } finally {
        setLoading(false);
      }
    };

    checkSession();
  }, []);

  return (
    <AuthContext.Provider value={{ teacher, loading, setTeacher }}>
      <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
        <AppContent />
      </BrowserRouter>
    </AuthContext.Provider>
  );
}
