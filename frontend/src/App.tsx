import { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import type { User } from './types';

// Components
import Login from './components/Login';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import Dashboard from './components/Dashboard';
import NewRequestForm from './components/NewRequestForm';
import AllRequests from './components/AllRequests';
import RequestDetail from './components/RequestDetail';
import MyRequests from './components/MyRequests';
import Reports from './components/Reports';
import Settings from './components/Settings';

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const location = useLocation();

  // Load user from localStorage on mount
  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    const savedToken = localStorage.getItem('token');
    const savedCollapsed = localStorage.getItem('sidebarCollapsed');

    if (savedUser && savedToken) {
      try {
        setUser(JSON.parse(savedUser));
        setToken(savedToken);
      } catch {
        localStorage.removeItem('user');
        localStorage.removeItem('token');
      }
    }

    if (savedCollapsed) {
      setSidebarCollapsed(savedCollapsed === 'true');
    }
  }, []);

  const handleLogin = (loggedInUser: User, authToken: string) => {
    setUser(loggedInUser);
    setToken(authToken);
    localStorage.setItem('user', JSON.stringify(loggedInUser));
    localStorage.setItem('token', authToken);
  };

  const handleLogout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
  };

  const toggleSidebar = () => {
    const newCollapsed = !sidebarCollapsed;
    setSidebarCollapsed(newCollapsed);
    localStorage.setItem('sidebarCollapsed', String(newCollapsed));
  };

  // Show login page if not authenticated
  if (!user || !token) {
    return <Login onLogin={handleLogin} />;
  }

  // Check if current route requires Agent/Admin role
  const agentAdminOnlyRoutes = ['/requests', '/reports'];
  const currentPath = location.pathname;
  const isAgentAdminRoute = agentAdminOnlyRoutes.some(
    (route) => currentPath === route || (route === '/requests' && currentPath === '/requests' && !currentPath.includes('/new'))
  );

  // Redirect Employee users trying to access agent/admin routes
  if (user.role === 'Employee' && isAgentAdminRoute && !currentPath.startsWith('/requests/')) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="app-layout">
      <Sidebar
        userRole={user.role}
        collapsed={sidebarCollapsed}
        onToggle={toggleSidebar}
      />
      <main className={`main-content ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
        <Topbar user={user} onLogout={handleLogout} />
        <div className="page-content">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard user={user} />} />
            <Route path="/requests/new" element={<NewRequestForm user={user} />} />
            <Route
              path="/requests"
              element={
                user.role === 'Employee' ? (
                  <Navigate to="/my-requests" replace />
                ) : (
                  <AllRequests user={user} />
                )
              }
            />
            <Route path="/requests/:id" element={<RequestDetail user={user} />} />
            <Route path="/my-requests" element={<MyRequests user={user} />} />
            <Route
              path="/reports"
              element={
                user.role === 'Employee' ? (
                  <Navigate to="/dashboard" replace />
                ) : (
                  <Reports user={user} />
                )
              }
            />
            <Route path="/settings" element={<Settings user={user} />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

export default App;
