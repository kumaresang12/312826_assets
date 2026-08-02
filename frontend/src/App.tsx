import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import RequestsList from './components/RequestsList';
import RaiseRequest from './components/RaiseRequest';
import AssignEmployee from './components/AssignEmployee';
import Dashboard from './components/Dashboard';
import EmployeeProfiles from './components/EmployeeProfiles';
import Reports from './components/Reports';
import { getTickets } from './api-client';

function App() {
  const location = useLocation();
  const [ticketCount, setTicketCount] = useState(0);

  useEffect(() => {
    getTickets().then(tickets => {
      const openCount = tickets.filter(t => t.status === 'Open' || t.status === 'In Progress').length;
      setTicketCount(openCount);
    }).catch(() => {
      // Ignore errors for badge count
    });
  }, [location.pathname]);

  const navItems = [
    { path: '/', label: 'Requests', icon: '🎫', badge: ticketCount > 0 ? ticketCount : undefined },
    { path: '/employees', label: 'Employees', icon: '👤' },
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/reports', label: 'Reports', icon: '📈' },
    { path: '/settings', label: 'Settings', icon: '⚙' },
  ];

  const isActive = (path: string) => {
    if (path === '/') {
      return location.pathname === '/' || location.pathname.startsWith('/requests') || location.pathname.startsWith('/raise');
    }
    return location.pathname.startsWith(path);
  };

  return (
    <div className="app-layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">SR</div>
          <span className="sidebar-brand">ServiceDesk</span>
        </div>

        <div className="sidebar-section-label">MAIN</div>

        <nav className="sidebar-nav">
          {navItems.map(item => (
            <Link
              key={item.path}
              to={item.path}
              className={`sidebar-nav-item ${isActive(item.path) ? 'active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
              {item.badge !== undefined && (
                <span className="nav-badge">{item.badge}</span>
              )}
            </Link>
          ))}
        </nav>

        <div className="sidebar-user">
          <div className="sidebar-user-avatar">AD</div>
          <div className="sidebar-user-info">
            <span className="sidebar-user-name">Admin</span>
            <span className="sidebar-user-email">admin@desk.com</span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <Routes>
          <Route path="/" element={<RequestsList />} />
          <Route path="/raise" element={<RaiseRequest />} />
          <Route path="/requests/:ticketId/assign" element={<AssignEmployee />} />
          <Route path="/employees" element={<EmployeeProfiles />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/settings" element={<SettingsPlaceholder />} />
        </Routes>
      </main>
    </div>
  );
}

function SettingsPlaceholder() {
  return (
    <>
      <header className="main-header">
        <h1 className="main-header-title">Settings</h1>
      </header>
      <div className="page-content" style={{ padding: '24px' }}>
        <div className="card">
          <div className="card-body">
            <p className="text-muted">Settings page coming soon.</p>
          </div>
        </div>
      </div>
    </>
  );
}

export default App;
