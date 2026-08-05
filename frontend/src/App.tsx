import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  ListTodo,
  PlusCircle,
  UserPlus,
  Users,
  BarChart3,
  Settings,
  Bell,
  LogOut,
  Layers,
} from 'lucide-react';

import RequestsList from './components/RequestsList';
import RaiseRequest from './components/RaiseRequest';
import AssignEmployee from './components/AssignEmployee';
import JobDashboard from './components/JobDashboard';
import EmployeeProfiles from './components/EmployeeProfiles';
import Reports from './components/Reports';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

interface NavItem {
  path: string;
  label: string;
  icon: React.ReactNode;
}

const mainNavItems: NavItem[] = [
  { path: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
  { path: '/requests', label: 'Requests', icon: <ListTodo size={20} /> },
  { path: '/raise-request', label: 'Raise Request', icon: <PlusCircle size={20} /> },
];

const managementNavItems: NavItem[] = [
  { path: '/assign', label: 'Assign Employee', icon: <UserPlus size={20} /> },
  { path: '/employees', label: 'Employee Profiles', icon: <Users size={20} /> },
  { path: '/reports', label: 'Reports', icon: <BarChart3 size={20} /> },
];

function Sidebar() {
  const location = useLocation();

  const isActive = (path: string) => {
    if (path === '/dashboard' && location.pathname === '/') return true;
    return location.pathname.startsWith(path);
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">
            <Layers size={20} color="white" />
          </div>
          <div>
            <div className="sidebar-logo-text">AIRE Worklist</div>
            <div className="sidebar-logo-subtitle">IT Service Desk</div>
          </div>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="sidebar-section">
          <div className="sidebar-section-title">Main</div>
          {mainNavItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`sidebar-nav-item ${isActive(item.path) ? 'active' : ''}`}
            >
              <span className="sidebar-nav-item-icon">{item.icon}</span>
              <span className="sidebar-nav-item-text">{item.label}</span>
            </Link>
          ))}
        </div>

        <div className="sidebar-section">
          <div className="sidebar-section-title">Management</div>
          {managementNavItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`sidebar-nav-item ${isActive(item.path) ? 'active' : ''}`}
            >
              <span className="sidebar-nav-item-icon">{item.icon}</span>
              <span className="sidebar-nav-item-text">{item.label}</span>
            </Link>
          ))}
        </div>

        <div className="sidebar-section">
          <div className="sidebar-section-title">System</div>
          <Link to="/settings" className="sidebar-nav-item">
            <span className="sidebar-nav-item-icon"><Settings size={20} /></span>
            <span className="sidebar-nav-item-text">Settings</span>
          </Link>
          <Link to="/notifications" className="sidebar-nav-item">
            <span className="sidebar-nav-item-icon"><Bell size={20} /></span>
            <span className="sidebar-nav-item-text">Notifications</span>
          </Link>
        </div>
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div className="sidebar-user-avatar">JD</div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">John Doe</div>
            <div className="sidebar-user-role">Administrator</div>
          </div>
          <button className="btn btn-ghost btn-icon" title="Log out">
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </aside>
  );
}

function AppContent() {
  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<JobDashboard />} />
          <Route path="/dashboard" element={<JobDashboard />} />
          <Route path="/requests" element={<RequestsList />} />
          <Route path="/raise-request" element={<RaiseRequest />} />
          <Route path="/assign" element={<AssignEmployee />} />
          <Route path="/assign/:ticketId" element={<AssignEmployee />} />
          <Route path="/employees" element={<EmployeeProfiles />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/settings" element={<PlaceholderPage title="Settings" />} />
          <Route path="/notifications" element={<PlaceholderPage title="Notifications" />} />
        </Routes>
      </main>
    </div>
  );
}

function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">{title}</h1>
        <p className="page-subtitle">This page is under construction.</p>
      </div>
      <div className="card">
        <div className="empty-state">
          <Settings size={64} className="empty-state-icon" />
          <h3 className="empty-state-title">{title}</h3>
          <p className="empty-state-description">
            This feature is coming soon. Check back later for updates.
          </p>
        </div>
      </div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter basename={BASE}>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;
