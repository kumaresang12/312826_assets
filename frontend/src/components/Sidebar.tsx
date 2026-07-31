import { Link, useLocation } from 'react-router-dom';
import { Ticket, Users, LayoutDashboard, BarChart3, Settings } from 'lucide-react';

interface SidebarProps {
  requestCount?: number;
}

export default function Sidebar({ requestCount = 12 }: SidebarProps) {
  const location = useLocation();

  const navItems = [
    { path: '/', icon: Ticket, label: 'Requests', badge: requestCount },
    { path: '/employees', icon: Users, label: 'Employees' },
    { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/reports', icon: BarChart3, label: 'Reports' },
    { path: '/settings', icon: Settings, label: 'Settings' },
  ];

  const isActive = (path: string) => {
    if (path === '/') {
      return location.pathname === '/' || location.pathname.startsWith('/requests');
    }
    return location.pathname.startsWith(path);
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">SR</div>
        <span className="sidebar-title">ServiceDesk</span>
      </div>

      <div className="sidebar-section-label">MAIN</div>

      <nav className="sidebar-nav">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`sidebar-nav-item ${isActive(item.path) ? 'active' : ''}`}
          >
            <item.icon size={16} className="nav-icon" />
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
          <div className="sidebar-user-name">Admin</div>
          <div className="sidebar-user-email">admin@desk.com</div>
        </div>
      </div>
    </aside>
  );
}
