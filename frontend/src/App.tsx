import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';

import LoginPage from './components/LoginPage';
import Layout from './components/Layout';
import DashboardPage from './components/DashboardPage';
import NewRequestPage from './components/NewRequestPage';
import AllRequestsPage from './components/AllRequestsPage';
import RequestDetailPage from './components/RequestDetailPage';
import ReportsPage from './components/ReportsPage';
import SettingsPage from './components/SettingsPage';
import type { User, AuthState } from './types';

const BASE_URL = import.meta.env.BASE_URL.replace(/\/$/, '');

// Storage keys
const AUTH_STORAGE_KEY = 'srt_auth';

function App() {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    token: null,
    isAuthenticated: false,
  });
  const [isLoading, setIsLoading] = useState(true);

  // Load auth state from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem(AUTH_STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as AuthState;
        if (parsed.user && parsed.token) {
          setAuthState({
            user: parsed.user,
            token: parsed.token,
            isAuthenticated: true,
          });
        }
      } catch {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    }
    setIsLoading(false);
  }, []);

  // Handle login
  const handleLogin = (user: User, token: string) => {
    const newState: AuthState = {
      user,
      token,
      isAuthenticated: true,
    };
    setAuthState(newState);
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(newState));
  };

  // Handle logout
  const handleLogout = () => {
    setAuthState({
      user: null,
      token: null,
      isAuthenticated: false,
    });
    localStorage.removeItem(AUTH_STORAGE_KEY);
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="loading-spinner">
        <div className="spinner" />
      </div>
    );
  }

  // Not authenticated - show login
  if (!authState.isAuthenticated || !authState.user) {
    return (
      <BrowserRouter basename={BASE_URL}>
        <Routes>
          <Route path="/login" element={<LoginPage onLogin={handleLogin} />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    );
  }

  // Authenticated - show app
  return (
    <BrowserRouter basename={BASE_URL}>
      <Routes>
        <Route
          element={<Layout user={authState.user} onLogout={handleLogout} />}
        >
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route
            path="/dashboard"
            element={<DashboardPage user={authState.user} />}
          />
          <Route
            path="/requests"
            element={<AllRequestsPage user={authState.user} />}
          />
          <Route
            path="/requests/new"
            element={<NewRequestPage user={authState.user} />}
          />
          <Route
            path="/requests/:id"
            element={<RequestDetailPage user={authState.user} />}
          />
          <Route
            path="/reports"
            element={<ReportsPage user={authState.user} />}
          />
          <Route
            path="/settings"
            element={<SettingsPage user={authState.user} />}
          />
          <Route path="/login" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
