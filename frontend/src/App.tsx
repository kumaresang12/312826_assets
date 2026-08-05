import { useState, createContext, useContext, useCallback } from 'react';
import { Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import {
  BookOpen,
  LayoutDashboard,
  Users,
  BookCopy,
  UserPlus,
  BarChart3,
  FileText,
  ArrowLeftRight,
  LogOut,
  Search,
  AlertCircle,
} from 'lucide-react';
import type { User, AuthState } from './types';
import * as api from './api-client';

// Pages
import LoginPage from './components/LoginPage';
import DashboardPage from './components/DashboardPage';
import ReportsPage from './components/ReportsPage';
import UsersPage from './components/UsersPage';
import BooksPage from './components/BooksPage';
import MembersPage from './components/MembersPage';
import LendingPage from './components/LendingPage';
import CatalogSearchPage from './components/CatalogSearchPage';

// Auth Context
interface AuthContextType extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}

function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authState, setAuthState] = useState<AuthState>(() => {
    const token = localStorage.getItem('auth_token');
    const userStr = localStorage.getItem('auth_user');
    if (token && userStr) {
      try {
        const user = JSON.parse(userStr) as User;
        return { user, token, isAuthenticated: true };
      } catch {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('auth_user');
      }
    }
    return { user: null, token: null, isAuthenticated: false };
  });

  const login = useCallback(async (email: string, password: string) => {
    const response = await api.login({ email, password });
    localStorage.setItem('auth_token', response.access_token);
    localStorage.setItem('auth_user', JSON.stringify(response.user));
    setAuthState({
      user: response.user,
      token: response.access_token,
      isAuthenticated: true,
    });
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
    setAuthState({ user: null, token: null, isAuthenticated: false });
  }, []);

  return (
    <AuthContext.Provider value={{ ...authState, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// Protected Route
function ProtectedRoute({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles?: string[];
}) {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return (
      <div className="page-content">
        <div className="alert alert-danger">
          <AlertCircle size={20} />
          Access Denied: Insufficient permissions
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

// Sidebar Component
function Sidebar() {
  const { user, logout } = useAuth();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  const adminNavItems = [
    { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/reports', icon: BarChart3, label: 'Reports' },
    { path: '/users', icon: Users, label: 'User Management' },
  ];

  const librarianNavItems = [
    { path: '/lending', icon: ArrowLeftRight, label: 'Lending Operations' },
    { path: '/books', icon: BookCopy, label: 'Book Catalog' },
    { path: '/members', icon: UserPlus, label: 'Members' },
  ];

  const memberNavItems = [
    { path: '/catalog', icon: Search, label: 'Search Catalog' },
    { path: '/my-books', icon: BookCopy, label: 'My Books' },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">
            <BookOpen />
          </div>
          <span className="sidebar-logo-text">Library System</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        {user?.role === 'ADMIN' && (
          <div className="nav-section">
            <div className="nav-section-title">Administration</div>
            {adminNavItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`nav-link ${isActive(item.path) ? 'active' : ''}`}
              >
                <item.icon />
                <span>{item.label}</span>
              </Link>
            ))}
          </div>
        )}

        {(user?.role === 'ADMIN' || user?.role === 'LIBRARIAN') && (
          <div className="nav-section">
            <div className="nav-section-title">Library Operations</div>
            {librarianNavItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`nav-link ${isActive(item.path) ? 'active' : ''}`}
              >
                <item.icon />
                <span>{item.label}</span>
              </Link>
            ))}
          </div>
        )}

        {user?.role === 'MEMBER' && (
          <div className="nav-section">
            <div className="nav-section-title">My Library</div>
            {memberNavItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`nav-link ${isActive(item.path) ? 'active' : ''}`}
              >
                <item.icon />
                <span>{item.label}</span>
              </Link>
            ))}
          </div>
        )}

        <div className="nav-section">
          <div className="nav-section-title">Quick Links</div>
          <Link
            to="/catalog"
            className={`nav-link ${isActive('/catalog') ? 'active' : ''}`}
          >
            <Search />
            <span>Search Catalog</span>
          </Link>
          <Link
            to="/help"
            className={`nav-link ${isActive('/help') ? 'active' : ''}`}
          >
            <FileText />
            <span>Help & Docs</span>
          </Link>
        </div>
      </nav>

      <div className="sidebar-footer">
        <div className="user-info">
          <div className="user-avatar">
            {user?.first_name?.charAt(0)}
            {user?.last_name?.charAt(0)}
          </div>
          <div className="user-details">
            <div className="user-name">
              {user?.first_name} {user?.last_name}
            </div>
            <div className="user-role">{user?.role}</div>
          </div>
        </div>
        <button className="nav-link" onClick={logout} style={{ width: '100%', marginTop: '8px' }}>
          <LogOut />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}

// Main Layout
function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">{children}</main>
    </div>
  );
}

// App Component
export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <MainLayout>
                <DashboardPage />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/reports"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <MainLayout>
                <ReportsPage />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/users"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <MainLayout>
                <UsersPage />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/books"
          element={
            <ProtectedRoute allowedRoles={['ADMIN', 'LIBRARIAN']}>
              <MainLayout>
                <BooksPage />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/members"
          element={
            <ProtectedRoute allowedRoles={['ADMIN', 'LIBRARIAN']}>
              <MainLayout>
                <MembersPage />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/lending"
          element={
            <ProtectedRoute allowedRoles={['ADMIN', 'LIBRARIAN']}>
              <MainLayout>
                <LendingPage />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/catalog"
          element={
            <ProtectedRoute>
              <MainLayout>
                <CatalogSearchPage />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-books"
          element={
            <ProtectedRoute>
              <MainLayout>
                <CatalogSearchPage />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/help"
          element={
            <ProtectedRoute>
              <MainLayout>
                <div className="page-header">
                  <h1 className="page-title">Help & Documentation</h1>
                </div>
                <div className="page-content">
                  <div className="card">
                    <div className="card-body">
                      <h3>Library Management System - Help</h3>
                      <p className="mt-4 text-gray-600">
                        Welcome to the Library Management System. This application helps manage library operations including book catalogs, member management, and lending operations.
                      </p>
                      <h4 className="mt-4 font-semibold">Key Features:</h4>
                      <ul className="mt-2" style={{ marginLeft: '20px', listStyle: 'disc' }}>
                        <li>Admin Dashboard with staff activity metrics</li>
                        <li>Book catalog management</li>
                        <li>Member registration and management</li>
                        <li>Book issue and return operations</li>
                        <li>Report generation and export</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AuthProvider>
  );
}
