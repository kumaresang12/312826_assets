import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  Calendar,
  ClipboardList,
  FileText,
  CalendarDays,
  Bell,
  Settings,
  LogOut,
  School,
  UserCog,
} from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
}

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
  roles: string[];
}

const navSections: { title: string; items: NavItem[] }[] = [
  {
    title: 'Main',
    items: [
      {
        label: 'Dashboard',
        path: '/',
        icon: <LayoutDashboard size={20} />,
        roles: ['admin', 'teacher', 'student', 'parent'],
      },
    ],
  },
  {
    title: 'Management',
    items: [
      {
        label: 'Students',
        path: '/students',
        icon: <Users size={20} />,
        roles: ['admin', 'teacher'],
      },
      {
        label: 'Teachers',
        path: '/teachers',
        icon: <GraduationCap size={20} />,
        roles: ['admin'],
      },
      {
        label: 'Classes',
        path: '/classes',
        icon: <School size={20} />,
        roles: ['admin'],
      },
      {
        label: 'Subjects',
        path: '/subjects',
        icon: <BookOpen size={20} />,
        roles: ['admin'],
      },
    ],
  },
  {
    title: 'Attendance',
    items: [
      {
        label: 'Take Attendance',
        path: '/attendance/take',
        icon: <ClipboardList size={20} />,
        roles: ['teacher'],
      },
      {
        label: 'Attendance History',
        path: '/attendance',
        icon: <FileText size={20} />,
        roles: ['admin', 'teacher'],
      },
      {
        label: 'My Attendance',
        path: '/my-attendance',
        icon: <Calendar size={20} />,
        roles: ['student', 'parent'],
      },
    ],
  },
  {
    title: 'Schedule',
    items: [
      {
        label: 'Timetable',
        path: '/timetable',
        icon: <CalendarDays size={20} />,
        roles: ['admin', 'teacher', 'student', 'parent'],
      },
      {
        label: 'Holidays',
        path: '/holidays',
        icon: <Calendar size={20} />,
        roles: ['admin'],
      },
      {
        label: 'Leave Requests',
        path: '/leaves',
        icon: <FileText size={20} />,
        roles: ['admin', 'teacher', 'student', 'parent'],
      },
    ],
  },
  {
    title: 'Reports',
    items: [
      {
        label: 'Reports',
        path: '/reports',
        icon: <FileText size={20} />,
        roles: ['admin', 'teacher'],
      },
    ],
  },
  {
    title: 'System',
    items: [
      {
        label: 'Notifications',
        path: '/notifications',
        icon: <Bell size={20} />,
        roles: ['admin', 'teacher', 'student', 'parent'],
      },
      {
        label: 'Settings',
        path: '/settings',
        icon: <Settings size={20} />,
        roles: ['admin'],
      },
      {
        label: 'Profile',
        path: '/profile',
        icon: <UserCog size={20} />,
        roles: ['admin', 'teacher', 'student', 'parent'],
      },
    ],
  },
];

export default function Sidebar({ isOpen }: SidebarProps) {
  const { user, logout } = useAuth();
  const location = useLocation();

  if (!isOpen) return null;

  const handleLogout = async () => {
    try {
      logout();
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <GraduationCap size={28} />
          <span>AttendEase</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        {navSections.map((section) => {
          const visibleItems = section.items.filter(
            (item) => user && item.roles.includes(user.role)
          );

          if (visibleItems.length === 0) return null;

          return (
            <div key={section.title} className="nav-section">
              <div className="nav-section-title">{section.title}</div>
              {visibleItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
                >
                  <span className="nav-item-icon">{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              ))}
            </div>
          );
        })}
      </nav>

      <div style={{ padding: 'var(--space-4)', borderTop: '1px solid var(--color-gray-800)' }}>
        <button
          onClick={handleLogout}
          className="nav-item"
          style={{ width: '100%', border: 'none', background: 'none', cursor: 'pointer' }}
        >
          <span className="nav-item-icon">
            <LogOut size={20} />
          </span>
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
