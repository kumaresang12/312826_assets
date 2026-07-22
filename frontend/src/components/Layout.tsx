import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Plus,
  FileText,
  FolderOpen,
  BarChart3,
  Settings,
  Bell,
  Search,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Menu,
  Users,
} from 'lucide-react';
import type { User, UserRole } from '../types';

interface LayoutProps {
  user: User;
  onLogout: () => void;
  children: React.ReactNode;
  pageTitle: string;
}

interface NavItem {
  path: string;
  label: string;
  icon: typeof LayoutDashboard;
  roles: UserRole[];
}

const navItems: NavItem[] = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['employee', 'agent', 'admin'] },
  { path: '/new-request', label: 'New Request', icon: Plus, roles: ['employee', 'agent', 'admin'] },
  { path: '/all-requests', label: 'All Requests', icon: FileText, roles: ['agent', 'admin'] },
  { path: '/my-requests', label: 'My Requests', icon: FolderOpen, roles: ['employee'] },
  { path: '/reports', label: 'Reports', icon: BarChart3, roles: ['admin'] },
  { path: '/settings', label: 'Settings', icon: Settings, roles: ['admin'] },
];

export default function Layout({ user, onLogout, children, pageTitle }: LayoutProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const visibleNavItems = navItems.filter((item) => item.roles.includes(user.role));

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="app-layout">
      <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <Link to="/" className="sidebar-logo">
            <div className="sidebar-logo-icon">
              <Users size={20} />
            </div>
            <span>Service Desk</span>
          </Link>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-title">Menu</div>
            {visibleNavItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
                onClick={() => setMobileOpen(false)}
              >
                <item.icon size={20} className="nav-item-icon" />
                <span>{item.label}</span>
              </Link>
            ))}
          </div>
        </nav>

        <div className="sidebar-footer">
          <button
            className="sidebar-toggle"
            onClick={() => setCollapsed(!collapsed)}
          >
            {collapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
            {!collapsed && <span>Collapse</span>}
          </button>
        </div>
      </aside>

      <div className={`main-content ${collapsed ? 'collapsed' : ''}`}>
        <header className={`topbar ${collapsed ? 'collapsed' : ''}`}>
          <div className="topbar-left">
            <button
              className="btn btn-ghost btn-icon"
              onClick={() => setMobileOpen(!mobileOpen)}
              style={{ display: 'none' }}
            >
              <Menu size={20} />
            </button>
            <h1 className="page-title">{pageTitle}</h1>
          </div>

          <div className="topbar-right">
            <div className="search-box">
              <Search size={16} className="search-icon" />
              <input
                type="text"
                className="search-input"
                placeholder="Search requests..."
              />
            </div>

            <button className="notification-btn">
              <Bell size={20} />
              <span className="notification-badge">3</span>
            </button>

            <div className="user-menu">
              <div className="user-avatar">{getInitials(user.name)}</div>
              <div className="user-info">
                <div className="user-name">{user.name}</div>
                <div className="user-role">{user.role}</div>
              </div>
            </div>

            <button className="btn btn-ghost btn-icon" onClick={onLogout} title="Logout">
              <LogOut size={20} />
            </button>
          </div>
        </header>

        <main className="page-container">{children}</main>
      </div>
    </div>
  );
}
