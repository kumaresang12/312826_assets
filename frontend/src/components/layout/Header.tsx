import React from 'react';
import { useLocation } from 'react-router-dom';
import { Bell, User } from 'lucide-react';

const pageNames: Record<string, string> = {
  '/': 'Dashboard',
  '/students': 'Students',
  '/teachers': 'Teachers',
  '/classes': 'Classes & Sections',
  '/subjects': 'Subjects',
  '/attendance': 'Mark Attendance',
  '/attendance/history': 'Attendance History',
  '/leaves': 'Leave Requests',
  '/leaves/apply': 'Apply for Leave',
  '/reports': 'Reports',
};

export function Header() {
  const location = useLocation();
  
  const getPageTitle = () => {
    // Check exact match first
    if (pageNames[location.pathname]) {
      return pageNames[location.pathname];
    }
    // Check for dynamic routes
    if (location.pathname.startsWith('/students/')) {
      return 'Student Details';
    }
    if (location.pathname.startsWith('/teachers/')) {
      return 'Teacher Details';
    }
    return 'Page';
  };

  return (
    <header className="header">
      <div className="header__left">
        <h1 className="header__title">{getPageTitle()}</h1>
      </div>
      <div className="header__right">
        <button className="header__icon-btn" aria-label="Notifications">
          <Bell size={20} />
          <span className="header__notification-dot"></span>
        </button>
        <div className="header__user">
          <div className="header__user-avatar">
            <User size={20} />
          </div>
          <div className="header__user-info">
            <span className="header__user-name">Admin</span>
            <span className="header__user-role">School Admin</span>
          </div>
        </div>
      </div>
    </header>
  );
}
