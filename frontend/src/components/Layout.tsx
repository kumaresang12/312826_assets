import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import {
  Headphones,
  LayoutDashboard,
  PlusCircle,
  FileText,
  BarChart3,
  Settings,
  LogOut,
} from 'lucide-react';
import type { User, UserRole } from '../types';

interface LayoutProps {
  user: User;
  onLogout: () => void;
}

interface NavItem {
  path: string;
  label: string;
  icon: React.ReactNode;
  roles: UserRole[];
}

const navItems: NavItem[] = [
  {
    path: '/dashboard',
    label: 'Dashboard',
    icon: <LayoutDashboard size={20} />,
    roles: ['employee', 'agent', 'admin'],
  },
  {
    path: '/requests/new',
    label: 'New Request',
    icon: <PlusCircle size={20} />,
    roles: ['employee'],
  },
  {
    path: '/requests',
    label: 'All Requests',
    icon: <FileText size={20} />,
    roles: ['employee', 'agent', 'admin'],
  },
  {
    path: '/reports',
    label: 'Reports',
    icon: <BarChart3 size={20} />,
    roles: ['admin'],
  },
  {
    path: '/settings',
    label: 'Settings',
    icon: <Settings size={20} />,
    roles: ['admin'],
  },
];

export default function Layout({ user, onLogout }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const filteredNavItems = navItems.filter((item) =>
    item.roles.includes(user.role)
  );

  const handleLogout = () => {
    onLogout();
    navigate('/login');
  };

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  const getRoleLabel = (role: UserRole) => {
    switch (role) {
      case 'admin':
        return 'Administrator';
      case 'agent':
        return 'HR Agent';
      case 'employee':
        return 'Employee';
      default:
        return role;
    }
  };

  // Determine current page title from path
  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/dashboard') return 'Dashboard';
    if (path === '/requests/new') return 'New Request';
    if (path.startsWith('/requests/') && path !== '/requests') return 'Request Details';
    if (path === '/requests') return 'All Requests';
    if (path === '/reports') return 'Reports';
    if (path === '/settings') return 'Settings';
    return 'Service Request Tracker';
  };

  // Check if nav item is active
  const isNavActive = (item: NavItem) => {
    if (item.path === '/requests') {
      // Exact match for /requests, but not for /requests/new or /requests/:id
      return location.pathname === '/requests';
    }
    if (item.path === '/requests/new') {
      return location.pathname === '/requests/new';
    }
    return location.pathname.startsWith(item.path);
  };

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">
              <Headphones size={20} />
            </div>
            <div className="sidebar-logo-text">
              Service Request
              <span>Tracker</span>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-title">Menu</div>
            {filteredNavItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`nav-link ${isNavActive(item) ? 'active' : ''}`}
              >
                <span className="nav-link-icon">{item.icon}</span>
                {item.label}
              </Link>
            ))}
          </div>
        </nav>

        <div className="sidebar-footer">
          <div
            className="user-menu"
            onClick={handleLogout}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && handleLogout()}
          >
            <div className="user-avatar">
              {getInitials(user.first_name, user.last_name)}
            </div>
            <div className="user-info">
              <div className="user-name">
                {user.first_name} {user.last_name}
              </div>
              <div className="user-role">{getRoleLabel(user.role)}</div>
            </div>
            <LogOut size={18} style={{ color: 'var(--color-gray-400)' }} />
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <h1 className="topbar-title">{getPageTitle()}</h1>
          <div className="topbar-actions">
            {user.role === 'employee' && location.pathname !== '/requests/new' && (
              <Link to="/requests/new" className="btn btn-primary">
                <PlusCircle size={16} />
                New Request
              </Link>
            )}
          </div>
        </header>

        <div className="main-content-body">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
