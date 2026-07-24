import { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { getCurrentUser, logout } from './api-client';
import type { User } from './types';

import LoginPage from './components/LoginPage';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import Dashboard from './components/Dashboard';
import CourseLibrary from './components/CourseLibrary';
import CourseDetail from './components/CourseDetail';
import MyLearning from './components/MyLearning';
import AssignTraining from './components/AssignTraining';
import Certifications from './components/Certifications';
import Settings from './components/Settings';

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const userData = await getCurrentUser();
        setUser(userData);
      } catch {
        // Not authenticated
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
  }, []);

  const handleLogin = (userData: User) => {
    setUser(userData);
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      // Ignore logout errors
    }
    setUser(null);
  };

  if (loading) {
    return (
      <div className="loading-container" style={{ minHeight: '100vh' }}>
        <div className="loading-spinner"></div>
        <span className="loading-text">Loading...</span>
      </div>
    );
  }

  if (!user) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return (
    <div className="app-layout">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
        userRole={user.role}
      />
      <main className="main-content" style={{ marginLeft: sidebarCollapsed ? 'var(--sidebar-collapsed-width)' : 'var(--sidebar-width)' }}>
        <TopBar user={user} onLogout={handleLogout} />
        <Routes>
          <Route path="/" element={<Dashboard userRole={user.role} />} />
          <Route path="/courses" element={<CourseLibrary />} />
          <Route path="/courses/:courseId" element={<CourseDetail userRole={user.role} />} />
          <Route path="/my-learning" element={<MyLearning />} />
          {(user.role === 'manager' || user.role === 'hr_admin') && (
            <Route path="/assign-training" element={<AssignTraining />} />
          )}
          <Route path="/certifications" element={<Certifications userRole={user.role} />} />
          {user.role === 'hr_admin' && (
            <Route path="/settings" element={<Settings />} />
          )}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
