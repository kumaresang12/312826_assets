import { BrowserRouter, Routes, Route, Navigate, Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  GraduationCap, 
  LayoutDashboard, 
  FileText, 
  Bell, 
  LogOut
} from 'lucide-react';
import Login from './components/Login';
import TeacherDashboard from './components/TeacherDashboard';
import AttendanceMarking from './components/AttendanceMarking';
import AdminDashboard from './components/AdminDashboard';
import AdminReports from './components/AdminReports';
import AdminNotifications from './components/AdminNotifications';
import type { User } from './types';

function getStoredUser(): User | null {
  const userStr = localStorage.getItem('user');
  if (userStr) {
    try {
      return JSON.parse(userStr);
    } catch {
      return null;
    }
  }
  return null;
}

function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode; allowedRoles?: string[] }) {
  const user = getStoredUser();
  const token = localStorage.getItem('token');

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={user.role === 'ADMINISTRATOR' ? '/admin' : '/teacher'} replace />;
  }

  return <>{children}</>;
}

function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const user = getStoredUser();

  if (!user) return null;

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };



  const teacherNavItems: Array<{ path: string; icon: typeof LayoutDashboard; label: string; exact?: boolean }> = [
    { path: '/teacher', icon: LayoutDashboard, label: 'My Classes', exact: true },
  ];

  const adminNavItems: Array<{ path: string; icon: typeof LayoutDashboard; label: string; exact?: boolean }> = [
    { path: '/admin', icon: LayoutDashboard, label: 'Dashboard', exact: true },
    { path: '/admin/reports', icon: FileText, label: 'Attendance Reports' },
    { path: '/admin/notifications', icon: Bell, label: 'Notifications' },
  ];

  const navItems = user.role === 'ADMINISTRATOR' ? adminNavItems : teacherNavItems;

  const isNavActive = (path: string, exact?: boolean) => {
    if (exact) {
      return location.pathname === path;
    }
    return location.pathname.startsWith(path);
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">
            <GraduationCap size={20} />
          </div>
          <span className="sidebar-logo-text">Attendance Tracker</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section">
          <div className="nav-section-title">
            {user.role === 'ADMINISTRATOR' ? 'Administration' : 'Teaching'}
          </div>
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-item ${isNavActive(item.path, item.exact) ? 'active' : ''}`}
            >
              <item.icon className="nav-item-icon" size={20} />
              {item.label}
            </Link>
          ))}
        </div>
      </nav>

      <div className="sidebar-footer">
        <div className="user-info">
          <div className="user-avatar">
            {user.first_name[0]}{user.last_name[0]}
          </div>
          <div className="user-details">
            <div className="user-name">{user.first_name} {user.last_name}</div>
            <div className="user-role">{user.role === 'ADMINISTRATOR' ? 'Administrator' : 'Teacher'}</div>
          </div>
        </div>
        <button
          className="nav-item"
          onClick={handleLogout}
          style={{ width: '100%', marginTop: 'var(--spacing-2)' }}
        >
          <LogOut className="nav-item-icon" size={20} />
          Sign Out
        </button>
      </div>
    </aside>
  );
}

function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}

function AppRoutes() {
  const user = getStoredUser();
  const token = localStorage.getItem('token');

  return (
    <Routes>
      <Route
        path="/login"
        element={
          token && user ? (
            <Navigate to={user.role === 'ADMINISTRATOR' ? '/admin' : '/teacher'} replace />
          ) : (
            <Login />
          )
        }
      />

      {/* Teacher Routes */}
      <Route
        path="/teacher"
        element={
          <ProtectedRoute allowedRoles={['TEACHER']}>
            <AppLayout>
              <TeacherDashboard />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/teacher/attendance/:classId"
        element={
          <ProtectedRoute allowedRoles={['TEACHER']}>
            <AppLayout>
              <AttendanceMarking />
            </AppLayout>
          </ProtectedRoute>
        }
      />

      {/* Admin Routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['ADMINISTRATOR']}>
            <AppLayout>
              <AdminDashboard />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/reports"
        element={
          <ProtectedRoute allowedRoles={['ADMINISTRATOR']}>
            <AppLayout>
              <AdminReports />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/notifications"
        element={
          <ProtectedRoute allowedRoles={['ADMINISTRATOR']}>
            <AppLayout>
              <AdminNotifications />
            </AppLayout>
          </ProtectedRoute>
        }
      />

      {/* Default redirect */}
      <Route
        path="/"
        element={
          token && user ? (
            <Navigate to={user.role === 'ADMINISTRATOR' ? '/admin' : '/teacher'} replace />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

  return (
    <BrowserRouter basename={basename}>
      <AppRoutes />
    </BrowserRouter>
  );
}
