import { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import type { User } from './types';

import Login from './components/Login';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import NewRequest from './components/NewRequest';
import AllRequests from './components/AllRequests';
import RequestDetail from './components/RequestDetail';
import MyRequests from './components/MyRequests';
import Reports from './components/Reports';
import Settings from './components/Settings';

const pageTitles: Record<string, string> = {
  '/': 'Dashboard',
  '/new-request': 'New Request',
  '/all-requests': 'All Requests',
  '/my-requests': 'My Requests',
  '/reports': 'Reports',
  '/settings': 'Settings',
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const location = useLocation();

  useEffect(() => {
    // Check for stored auth
    const storedUser = localStorage.getItem('servicedesk_user');
    const storedToken = localStorage.getItem('servicedesk_token');
    
    if (storedUser && storedToken) {
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        localStorage.removeItem('servicedesk_user');
        localStorage.removeItem('servicedesk_token');
      }
    }
    setLoading(false);
  }, []);

  const handleLogin = (loggedInUser: User, authToken: string) => {
    setUser(loggedInUser);
    localStorage.setItem('servicedesk_user', JSON.stringify(loggedInUser));
    localStorage.setItem('servicedesk_token', authToken);
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('servicedesk_user');
    localStorage.removeItem('servicedesk_token');
  };

  // Get page title
  const getPageTitle = () => {
    if (location.pathname.startsWith('/requests/')) {
      return 'Request Details';
    }
    return pageTitles[location.pathname] || 'Service Desk';
  };

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
      }}>
        <span className="spinner" style={{ width: 40, height: 40 }} />
      </div>
    );
  }

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <Layout user={user} onLogout={handleLogout} pageTitle={getPageTitle()}>
      <Routes>
        <Route path="/" element={<Dashboard user={user} />} />
        <Route path="/new-request" element={<NewRequest user={user} />} />
        
        {/* Agent/Admin only routes */}
        {(user.role === 'agent' || user.role === 'admin') && (
          <Route path="/all-requests" element={<AllRequests user={user} />} />
        )}
        
        {/* Employee only routes */}
        {user.role === 'employee' && (
          <Route path="/my-requests" element={<MyRequests user={user} />} />
        )}
        
        {/* Request detail - accessible to all */}
        <Route path="/requests/:id" element={<RequestDetail user={user} />} />
        
        {/* Admin only routes */}
        {user.role === 'admin' && (
          <>
            <Route path="/reports" element={<Reports />} />
            <Route path="/settings" element={<Settings currentUser={user} />} />
          </>
        )}
        
        {/* Fallback redirect */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}
