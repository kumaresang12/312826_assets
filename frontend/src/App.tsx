/**
 * Service Desk Application
 * Main entry point with routing and authentication
 */

import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import type { User } from './types';

// Components
import Login from './components/Login';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import NewRequest from './components/NewRequest';
import AllRequests from './components/AllRequests';
import RequestDetail from './components/RequestDetail';
import MyRequests from './components/MyRequests';
import Reports from './components/Reports';
import Settings from './components/Settings';

const STORAGE_KEY = 'service_desk_auth';

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for saved auth state
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const { user: savedUser } = JSON.parse(saved);
        setUser(savedUser);
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    setLoading(false);
  }, []);

  const handleLogin = (loggedInUser: User, authToken: string) => {
    setUser(loggedInUser);
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ user: loggedInUser, token: authToken }));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem(STORAGE_KEY);
  };

  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        height: '100vh',
        background: 'var(--color-background)',
      }}>
        <div className="loading-spinner" style={{ width: '40px', height: '40px' }} />
      </div>
    );
  }

  const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

  // Not authenticated - show login
  if (!user) {
    return (
      <BrowserRouter basename={basename}>
        <Routes>
          <Route path="/login" element={<Login onLogin={handleLogin} />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    );
  }

  // Authenticated - show app with role-based routing
  const defaultRoute = user.role === 'employee' ? '/my-requests' : '/dashboard';

  return (
    <BrowserRouter basename={basename}>
      <Layout user={user} onLogout={handleLogout}>
        <Routes>
          {/* Redirect root to appropriate default */}
          <Route path="/" element={<Navigate to={defaultRoute} replace />} />
          
          {/* Dashboard - agents and admins only */}
          {(user.role === 'agent' || user.role === 'admin') && (
            <Route path="/dashboard" element={<Dashboard />} />
          )}
          
          {/* New Request - all roles */}
          <Route path="/requests/new" element={<NewRequest user={user} />} />
          
          {/* All Requests - agents and admins only */}
          {(user.role === 'agent' || user.role === 'admin') && (
            <Route path="/requests" element={<AllRequests user={user} />} />
          )}
          
          {/* Request Detail - all roles */}
          <Route path="/requests/:id" element={<RequestDetail user={user} />} />
          
          {/* My Requests - employees only */}
          {user.role === 'employee' && (
            <Route path="/my-requests" element={<MyRequests user={user} />} />
          )}
          
          {/* Reports - admins only */}
          {user.role === 'admin' && (
            <Route path="/reports" element={<Reports />} />
          )}
          
          {/* Settings - admins only */}
          {user.role === 'admin' && (
            <Route path="/settings" element={<Settings />} />
          )}
          
          {/* Catch-all redirect */}
          <Route path="*" element={<Navigate to={defaultRoute} replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;
