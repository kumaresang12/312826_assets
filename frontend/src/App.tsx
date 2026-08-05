import { useState, useEffect } from 'react';
import { Routes, Route, NavLink, useLocation } from 'react-router-dom';
import { 
  TicketIcon, 
  Users, 
  LayoutDashboard, 
  FileText, 
  Settings,
  ChevronRight
} from 'lucide-react';

// Components
import RequestsList from './components/RequestsList';
import RaiseRequest from './components/RaiseRequest';
import AssignEmployee from './components/AssignEmployee';
import JobDashboard from './components/JobDashboard';
import EmployeeProfiles from './components/EmployeeProfiles';
import Reports from './components/Reports';

// API
import { getTickets } from './api-client';

function App() {
  const location = useLocation();
  const [ticketCount, setTicketCount] = useState(0);

  useEffect(() => {
    async function loadCounts() {
      try {
        const tickets = await getTickets();
        const openCount = tickets.filter(t => t.status === 'Open' || t.status === 'In Progress').length;
        setTicketCount(openCount);
      } catch (error) {
        console.error('Failed to load ticket count:', error);
      }
    }
    loadCounts();
  }, [location.pathname]);

  return (
    <div className="app-layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">SR</div>
            <div className="sidebar-logo-text">
              ServiceDesk <span>MAIN</span>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-title">Menu</div>
            
            <NavLink 
              to="/requests" 
              className={({ isActive }) => `nav-item ${isActive || location.pathname === '/' ? 'active' : ''}`}
            >
              <TicketIcon className="nav-icon" />
              <span>Requests</span>
              {ticketCount > 0 && <span className="nav-badge">{ticketCount}</span>}
            </NavLink>

            <NavLink 
              to="/employees" 
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <Users className="nav-icon" />
              <span>Employees</span>
            </NavLink>

            <NavLink 
              to="/dashboard" 
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <LayoutDashboard className="nav-icon" />
              <span>Dashboard</span>
            </NavLink>

            <NavLink 
              to="/reports" 
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <FileText className="nav-icon" />
              <span>Reports</span>
            </NavLink>
          </div>

          <div className="nav-section">
            <div className="nav-section-title">System</div>
            
            <NavLink 
              to="/settings" 
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <Settings className="nav-icon" />
              <span>Settings</span>
            </NavLink>
          </div>
        </nav>

        <div className="sidebar-footer">
          <div className="user-card">
            <div className="user-avatar">AS</div>
            <div className="user-info">
              <div className="user-name">Anna Smith</div>
              <div className="user-email">anna.smith@company.com</div>
            </div>
            <ChevronRight size={16} style={{ color: 'var(--color-gray-400)' }} />
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <Routes>
          <Route path="/" element={<RequestsList />} />
          <Route path="/requests" element={<RequestsList />} />
          <Route path="/requests/new" element={<RaiseRequest />} />
          <Route path="/requests/:ticketId" element={<AssignEmployee />} />
          <Route path="/employees" element={<EmployeeProfiles />} />
          <Route path="/dashboard" element={<JobDashboard />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/settings" element={<SettingsPlaceholder />} />
        </Routes>
      </main>
    </div>
  );
}

function SettingsPlaceholder() {
  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">Settings</h1>
        </div>
      </div>
      <div className="page-content">
        <div className="card">
          <div className="card-body">
            <div className="empty-state">
              <Settings size={64} style={{ color: 'var(--color-gray-300)', marginBottom: 'var(--space-4)' }} />
              <h2 className="empty-state-title">Settings</h2>
              <p className="empty-state-description">
                System settings and configuration options will be available here.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
