import { Routes, Route, Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Calendar,
  Users,
  ClipboardList,
  UserCheck,
  Settings,
  Activity,
  LogOut,
} from 'lucide-react';

import Dashboard from './components/Dashboard';
import Appointments from './components/Appointments';
import QueueManagement from './components/QueueManagement';
import Patients from './components/Patients';
import CheckIn from './components/CheckIn';
import SettingsPage from './components/Settings';

function App() {
  const location = useLocation();

  const navItems = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/appointments', label: 'Appointments', icon: Calendar },
    { path: '/queue', label: 'Queue Management', icon: ClipboardList },
    { path: '/patients', label: 'Patients', icon: Users },
    { path: '/check-in', label: 'Check-In', icon: UserCheck },
    { path: '/settings', label: 'Settings', icon: Settings },
  ];

  const getPageTitle = () => {
    const currentPath = location.pathname;
    const navItem = navItems.find(item => item.path === currentPath);
    return navItem?.label || 'Dashboard';
  };

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">
              <Activity size={24} />
            </div>
            <div className="sidebar-logo-text">
              <h1>MedQueue</h1>
              <span>Hospital Management</span>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-title">Main Menu</div>
            {navItems.slice(0, 5).map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
                >
                  <Icon size={20} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>

          <div className="nav-section">
            <div className="nav-section-title">System</div>
            {navItems.slice(5).map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
                >
                  <Icon size={20} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>

        <div className="sidebar-footer">
          <div className="user-info">
            <div className="user-avatar">AJ</div>
            <div className="user-details">
              <div className="user-name">Alice Johnson</div>
              <div className="user-role">Front Desk Staff</div>
            </div>
            <button className="btn btn-ghost btn-icon" title="Logout">
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="main-header">
          <h2 className="page-title">{getPageTitle()}</h2>
          <div className="header-actions">
            <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
              {new Date().toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </span>
          </div>
        </header>

        <div className="main-body">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/appointments" element={<Appointments />} />
            <Route path="/queue" element={<QueueManagement />} />
            <Route path="/patients" element={<Patients />} />
            <Route path="/check-in" element={<CheckIn />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

export default App;
