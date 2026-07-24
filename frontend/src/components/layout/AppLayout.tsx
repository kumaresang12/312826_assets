import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, UserCircle, GraduationCap, BookOpen,
  Calendar, ClipboardCheck, FileText, Bell, Settings, LogOut,
  Menu, Search, Moon, Sun, ChevronDown, School, CalendarDays,
  Clock, Megaphone
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useNotifications } from '../../contexts/NotificationContext';

interface NavItem {
  path: string;
  label: string;
  icon: React.ReactNode;
  roles?: string[];
}

const navItems: NavItem[] = [
  { path: '/', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
  { path: '/students', label: 'Students', icon: <GraduationCap size={20} />, roles: ['admin', 'teacher'] },
  { path: '/teachers', label: 'Teachers', icon: <Users size={20} />, roles: ['admin'] },
  { path: '/parents', label: 'Parents', icon: <UserCircle size={20} />, roles: ['admin'] },
  { path: '/classes', label: 'Classes', icon: <School size={20} />, roles: ['admin'] },
  { path: '/subjects', label: 'Subjects', icon: <BookOpen size={20} />, roles: ['admin'] },
  { path: '/timetable', label: 'Timetable', icon: <Clock size={20} />, roles: ['admin', 'teacher'] },
  { path: '/calendar', label: 'Calendar', icon: <CalendarDays size={20} /> },
  { path: '/attendance', label: 'Attendance', icon: <ClipboardCheck size={20} />, roles: ['admin', 'teacher'] },
  { path: '/attendance/student/me', label: 'My Attendance', icon: <ClipboardCheck size={20} />, roles: ['student'] },
  { path: '/leave', label: 'Leave', icon: <Calendar size={20} /> },
  { path: '/reports', label: 'Reports', icon: <FileText size={20} />, roles: ['admin', 'teacher'] },
  { path: '/announcements', label: 'Announcements', icon: <Megaphone size={20} /> },
  { path: '/notifications', label: 'Notifications', icon: <Bell size={20} /> },
  { path: '/settings', label: 'Settings', icon: <Settings size={20} />, roles: ['admin'] },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showSuccess } = useNotifications();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const filteredNavItems = navItems.filter(item => {
    if (!item.roles) return true;
    return user && item.roles.includes(user.role);
  });

  const handleLogout = async () => {
    await logout();
    showSuccess('Logged out successfully');
    navigate('/login');
  };

  const getInitials = (firstName?: string, lastName?: string) => {
    const first = firstName?.charAt(0) || '';
    const last = lastName?.charAt(0) || '';
    return (first + last).toUpperCase() || 'U';
  };

  return (
    <div className="app-layout">
      <aside className={`sidebar ${sidebarOpen ? '' : 'collapsed'}`}>
        <div className="sidebar-logo">
          <h1>Student Records</h1>
        </div>
        <nav className="sidebar-nav">
          <div className="nav-section">
            {filteredNavItems.map(item => (
              <Link
                key={item.path}
                to={item.path}
                className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            ))}
          </div>
        </nav>
      </aside>

      <div className="main-content">
        <header className="header">
          <div className="header-left">
            <button
              className="header-icon-btn"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              <Menu size={20} />
            </button>
            <div className="header-search">
              <Search size={18} />
              <input type="text" placeholder="Search..." />
            </div>
          </div>
          <div className="header-right">
            <button className="header-icon-btn" onClick={toggleTheme}>
              {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
            </button>
            <Link to="/notifications" className="header-icon-btn">
              <Bell size={20} />
              <span className="badge">3</span>
            </Link>
            <div className="dropdown">
              <div
                className="user-menu"
                onClick={() => setUserMenuOpen(!userMenuOpen)}
              >
                <div className="user-avatar">
                  {getInitials(user?.first_name, user?.last_name)}
                </div>
                <div className="user-info">
                  <div className="user-name">
                    {user?.first_name} {user?.last_name}
                  </div>
                  <div className="user-role">{user?.role}</div>
                </div>
                <ChevronDown size={16} />
              </div>
              {userMenuOpen && (
                <div className="dropdown-menu">
                  <Link
                    to="/profile"
                    className="dropdown-item"
                    onClick={() => setUserMenuOpen(false)}
                  >
                    <UserCircle size={16} />
                    Profile
                  </Link>
                  <Link
                    to="/change-password"
                    className="dropdown-item"
                    onClick={() => setUserMenuOpen(false)}
                  >
                    <Settings size={16} />
                    Change Password
                  </Link>
                  <div className="dropdown-divider" />
                  <button
                    className="dropdown-item danger"
                    onClick={handleLogout}
                  >
                    <LogOut size={16} />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
