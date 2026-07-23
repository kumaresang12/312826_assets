import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  Calendar,
  Clock,
  CalendarDays,
  FileText,
  Bell,
  Settings,
  ClipboardCheck,
  UserCheck,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Header } from './Header';

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
  roles?: string[];
}

const navSections: { label: string; items: NavItem[] }[] = [
  {
    label: 'Main',
    items: [
      { label: 'Dashboard', path: '/', icon: <LayoutDashboard size={20} /> },
    ],
  },
  {
    label: 'Management',
    items: [
      { label: 'Students', path: '/students', icon: <Users size={20} />, roles: ['admin', 'teacher'] },
      { label: 'Teachers', path: '/teachers', icon: <GraduationCap size={20} />, roles: ['admin'] },
      { label: 'Classes', path: '/classes', icon: <BookOpen size={20} />, roles: ['admin'] },
      { label: 'Subjects', path: '/subjects', icon: <BookOpen size={20} />, roles: ['admin'] },
    ],
  },
  {
    label: 'Attendance',
    items: [
      { label: 'Take Attendance', path: '/attendance/take', icon: <UserCheck size={20} />, roles: ['admin', 'teacher'] },
      { label: 'Attendance History', path: '/attendance/history', icon: <ClipboardCheck size={20} />, roles: ['admin', 'teacher'] },
    ],
  },
  {
    label: 'Schedule',
    items: [
      { label: 'Timetable', path: '/timetable', icon: <Clock size={20} /> },
      { label: 'Holidays', path: '/holidays', icon: <CalendarDays size={20} />, roles: ['admin'] },
      { label: 'Leaves', path: '/leaves', icon: <Calendar size={20} /> },
    ],
  },
  {
    label: 'Other',
    items: [
      { label: 'Reports', path: '/reports', icon: <FileText size={20} />, roles: ['admin', 'teacher'] },
      { label: 'Notifications', path: '/notifications', icon: <Bell size={20} /> },
      { label: 'Settings', path: '/settings', icon: <Settings size={20} />, roles: ['admin'] },
    ],
  },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const { user } = useAuth();

  const isActive = (path: string) => {
    if (path === '/') {
      return location.pathname === '/';
    }
    return location.pathname.startsWith(path);
  };

  const canAccess = (item: NavItem) => {
    if (!item.roles) return true;
    if (!user) return false;
    return item.roles.includes(user.role);
  };

  return (
    <div className="app-layout">
      {/* Mobile menu button */}
      <button
        className="btn btn-ghost btn-icon"
        onClick={() => setSidebarOpen(!sidebarOpen)}
        style={{
          position: 'fixed',
          top: 'var(--space-4)',
          left: 'var(--space-4)',
          zIndex: 60,
          display: 'none',
        }}
      >
        {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 'var(--radius-lg)',
                backgroundColor: 'var(--color-primary-500)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <GraduationCap size={18} color="white" />
            </div>
            <span className="sidebar-logo-text">AttendTrack</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navSections.map((section) => {
            const visibleItems = section.items.filter(canAccess);
            if (visibleItems.length === 0) return null;

            return (
              <div key={section.label} className="sidebar-nav-section">
                <div className="sidebar-nav-label">{section.label}</div>
                {visibleItems.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`sidebar-nav-item ${isActive(item.path) ? 'active' : ''}`}
                    onClick={() => setSidebarOpen(false)}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </Link>
                ))}
              </div>
            );
          })}
        </nav>
      </aside>

      {/* Main content */}
      <main className="main-content">
        <Header />
        <div className="page-content">{children}</div>
      </main>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            zIndex: 40,
          }}
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
}
