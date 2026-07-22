import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  PenSquare,
  ClipboardList,
  Calendar,
  CheckSquare,
  Settings,
  HelpCircle,
  LogOut,
  Briefcase,
} from 'lucide-react';
import type { UserRole } from '../types';

interface SidebarProps {
  userRole: UserRole;
  isOpen: boolean;
  onClose: () => void;
  onLogout: () => void;
}

interface NavItem {
  path: string;
  label: string;
  icon: React.ReactNode;
  roles?: UserRole[];
}

const navItems: NavItem[] = [
  {
    path: '/dashboard',
    label: 'Dashboard',
    icon: <LayoutDashboard size={20} />,
  },
  {
    path: '/apply-leave',
    label: 'Apply Leave',
    icon: <PenSquare size={20} />,
  },
  {
    path: '/my-leaves',
    label: 'My Leaves',
    icon: <ClipboardList size={20} />,
  },
  {
    path: '/team-calendar',
    label: 'Team Calendar',
    icon: <Calendar size={20} />,
  },
  {
    path: '/approvals',
    label: 'Approvals',
    icon: <CheckSquare size={20} />,
    roles: ['manager', 'hr_admin'],
  },
  {
    path: '/leave-policies',
    label: 'Leave Policies',
    icon: <Settings size={20} />,
    roles: ['hr_admin'],
  },
];

const secondaryItems: NavItem[] = [
  {
    path: '/help',
    label: 'Help & Support',
    icon: <HelpCircle size={20} />,
  },
];

export function Sidebar({ userRole, isOpen, onClose, onLogout }: SidebarProps) {
  const location = useLocation();

  const filteredNavItems = navItems.filter(
    (item) => !item.roles || item.roles.includes(userRole)
  );

  return (
    <>
      {isOpen && <div className="sidebar-overlay" onClick={onClose} />}
      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">
              <Briefcase size={20} color="white" />
            </div>
            <span className="sidebar-logo-text">Leave Management</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-nav-section">
            <div className="sidebar-nav-label">Main Menu</div>
            {filteredNavItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`sidebar-nav-item ${
                  location.pathname === item.path ? 'active' : ''
                }`}
                onClick={onClose}
              >
                <span className="sidebar-nav-item-icon">{item.icon}</span>
                {item.label}
              </Link>
            ))}
          </div>

          <div className="sidebar-nav-section">
            <div className="sidebar-nav-label">Support</div>
            {secondaryItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`sidebar-nav-item ${
                  location.pathname === item.path ? 'active' : ''
                }`}
                onClick={onClose}
              >
                <span className="sidebar-nav-item-icon">{item.icon}</span>
                {item.label}
              </Link>
            ))}
          </div>
        </nav>

        <div className="sidebar-footer">
          <button className="sidebar-nav-item" onClick={onLogout}>
            <span className="sidebar-nav-item-icon">
              <LogOut size={20} />
            </span>
            Logout
          </button>
        </div>
      </aside>
    </>
  );
}
