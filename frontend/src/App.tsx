import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Ticket, Users, LayoutDashboard, BarChart3, Settings } from 'lucide-react';
import { getRequests } from './api-client';
import RequestsList from './components/RequestsList';
import RaiseRequest from './components/RaiseRequest';
import AssignEmployee from './components/AssignEmployee';
import Dashboard from './components/Dashboard';
import Employees from './components/Employees';
import Reports from './components/Reports';

function App() {
  const location = useLocation();
  const [requestCount, setRequestCount] = useState(0);

  useEffect(() => {
    getRequests().then(requests => {
      const activeCount = requests.filter(r => r.status === 'open' || r.status === 'in_progress').length;
      setRequestCount(activeCount);
    }).catch(console.error);
  }, [location.pathname]);

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/' || location.pathname.startsWith('/requests');
    return location.pathname.startsWith(path);
  };

  return (
    <div className="app-layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">SR</div>
          <span className="sidebar-title">ServiceDesk</span>
        </div>

        <div className="sidebar-section">
          <div className="sidebar-section-label">MAIN</div>
        </div>

        <nav className="sidebar-nav">
          <Link to="/" className={`sidebar-nav-item ${isActive('/') ? 'active' : ''}`}>
            <Ticket className="icon" />
            <span>Requests</span>
            {requestCount > 0 && <span className="nav-badge">{requestCount}</span>}
          </Link>
          <Link to="/employees" className={`sidebar-nav-item ${isActive('/employees') ? 'active' : ''}`}>
            <Users className="icon" />
            <span>Employees</span>
          </Link>
          <Link to="/dashboard" className={`sidebar-nav-item ${isActive('/dashboard') ? 'active' : ''}`}>
            <LayoutDashboard className="icon" />
            <span>Dashboard</span>
          </Link>
          <Link to="/reports" className={`sidebar-nav-item ${isActive('/reports') ? 'active' : ''}`}>
            <BarChart3 className="icon" />
            <span>Reports</span>
          </Link>
          <div className="sidebar-nav-item">
            <Settings className="icon" />
            <span>Settings</span>
          </div>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user-avatar">AD</div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">Admin</div>
            <div className="sidebar-user-email">admin@desk.com</div>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="main-content">
        <Routes>
          <Route path="/" element={<RequestsList />} />
          <Route path="/requests" element={<RequestsList />} />
          <Route path="/requests/new" element={<RaiseRequest />} />
          <Route path="/requests/:id/assign" element={<AssignEmployee />} />
          <Route path="/employees" element={<Employees />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/reports" element={<Reports />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
