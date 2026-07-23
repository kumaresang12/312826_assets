import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  List,
  FileText,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  Headphones,
} from 'lucide-react';
import type { UserRole } from '../types';

interface SidebarProps {
  userRole: UserRole;
  collapsed: boolean;
  onToggle: () => void;
}

interface NavItem {
  icon: React.ReactNode;
  label: string;
  path: string;
  roles: UserRole[];
}

const navItems: NavItem[] = [
  {
    icon: <LayoutDashboard size={20} />,
    label: 'Dashboard',
    path: '/dashboard',
    roles: ['Employee', 'Agent', 'Admin'],
  },
  {
    icon: <PlusCircle size={20} />,
    label: 'New Request',
    path: '/requests/new',
    roles: ['Employee', 'Agent', 'Admin'],
  },
  {
    icon: <List size={20} />,
    label: 'All Requests',
    path: '/requests',
    roles: ['Agent', 'Admin'],
  },
  {
    icon: <FileText size={20} />,
    label: 'My Requests',
    path: '/my-requests',
    roles: ['Employee', 'Agent', 'Admin'],
  },
  {
    icon: <BarChart3 size={20} />,
    label: 'Reports',
    path: '/reports',
    roles: ['Agent', 'Admin'],
  },
  {
    icon: <Settings size={20} />,
    label: 'Settings',
    path: '/settings',
    roles: ['Employee', 'Agent', 'Admin'],
  },
];

export default function Sidebar({ userRole, collapsed, onToggle }: SidebarProps) {
  const location = useLocation();
  const filteredItems = navItems.filter((item) => item.roles.includes(userRole));

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-header">
        <Link to="/dashboard" className="sidebar-logo">
          <div className="sidebar-logo-icon">
            <Headphones size={20} />
          </div>
          <span>Service Tracker</span>
        </Link>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section">
          <div className="nav-section-title">Main Menu</div>
          {filteredItems.map((item) => {
            const isActive = location.pathname === item.path || 
              (item.path === '/requests' && location.pathname.startsWith('/requests/') && !location.pathname.includes('/new'));
            
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`nav-item ${isActive ? 'active' : ''}`}
                title={collapsed ? item.label : undefined}
              >
                <span className="nav-item-icon">{item.icon}</span>
                <span className="nav-item-label">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      <div className="sidebar-footer">
        <button className="sidebar-toggle" onClick={onToggle}>
          {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          {!collapsed && <span>Collapse</span>}
        </button>
      </div>
    </aside>
  );
}
