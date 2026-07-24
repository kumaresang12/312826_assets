import { Link, useLocation } from 'react-router-dom';
import {
  GraduationCap,
  LayoutDashboard,
  BookOpen,
  FolderOpen,
  UserPlus,
  Award,
  Settings,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type { UserRole } from '../types';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  userRole: UserRole;
}

export default function Sidebar({ collapsed, onToggle, userRole }: SidebarProps) {
  const location = useLocation();

  const navItems = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['employee', 'manager', 'hr_admin'] },
    { path: '/courses', label: 'Course Library', icon: BookOpen, roles: ['employee', 'manager', 'hr_admin'] },
    { path: '/my-learning', label: 'My Learning', icon: FolderOpen, roles: ['employee', 'manager', 'hr_admin'] },
    { path: '/assign-training', label: 'Assign Training', icon: UserPlus, roles: ['manager', 'hr_admin'] },
    { path: '/certifications', label: 'Certifications', icon: Award, roles: ['employee', 'manager', 'hr_admin'] },
    { path: '/settings', label: 'Settings', icon: Settings, roles: ['hr_admin'] },
  ];

  const filteredNavItems = navItems.filter((item) => item.roles.includes(userRole));

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-header">
        <Link to="/" className="sidebar-logo">
          <div className="sidebar-logo-icon">
            <GraduationCap size={22} />
          </div>
          <span className="sidebar-logo-text">LearnHub</span>
        </Link>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section">
          <div className="nav-section-title">Menu</div>
          {filteredNavItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
            >
              <item.icon size={20} className="nav-item-icon" />
              <span className="nav-item-text">{item.label}</span>
            </Link>
          ))}
        </div>
      </nav>

      <div className="sidebar-footer">
        <button className="sidebar-toggle" onClick={onToggle}>
          {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
      </div>
    </aside>
  );
}
