import { Link, useLocation } from 'react-router-dom';
import { Ticket, Users, LayoutDashboard, BarChart3, Settings } from 'lucide-react';

interface NavItem {
  path: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
}

export default function Sidebar() {
  const location = useLocation();

  const navItems: NavItem[] = [
    { path: '/requests', label: 'Requests', icon: <Ticket size={14} />, badge: 12 },
    { path: '/employees', label: 'Employees', icon: <Users size={14} /> },
    { path: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={14} /> },
    { path: '/reports', label: 'Reports', icon: <BarChart3 size={14} /> },
  ];

  const isActive = (path: string) => {
    if (path === '/requests') {
      return location.pathname.startsWith('/requests');
    }
    return location.pathname === path;
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">SR</div>
        <span className="sidebar-title">ServiceDesk</span>
      </div>

      <div className="sidebar-section">
        <div className="sidebar-section-title">MAIN</div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`sidebar-nav-item ${isActive(item.path) ? 'active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
              {item.badge && <span className="nav-badge">{item.badge}</span>}
            </Link>
          ))}
          <div className="sidebar-nav-item">
            <span className="nav-icon"><Settings size={14} /></span>
            <span>Settings</span>
          </div>
        </nav>
      </div>

      <div className="sidebar-footer">
        <div className="sidebar-avatar">AD</div>
        <div className="sidebar-user-info">
          <div className="sidebar-user-name">Admin</div>
          <div className="sidebar-user-email">admin@desk.com</div>
        </div>
      </div>
    </aside>
  );
}
