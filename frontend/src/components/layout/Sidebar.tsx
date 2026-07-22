import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  Layers,
  Calendar,
  ClipboardList,
  FileText,
  BarChart3,
} from 'lucide-react';

const navItems = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/students', label: 'Students', icon: Users },
  { path: '/teachers', label: 'Teachers', icon: GraduationCap },
  { path: '/classes', label: 'Classes', icon: Layers },
  { path: '/subjects', label: 'Subjects', icon: BookOpen },
  { path: '/attendance', label: 'Mark Attendance', icon: Calendar },
  { path: '/attendance/history', label: 'Attendance History', icon: ClipboardList },
  { path: '/leaves', label: 'Leave Requests', icon: FileText },
  { path: '/reports', label: 'Reports', icon: BarChart3 },
];

export function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar__header">
        <div className="sidebar__logo">
          <GraduationCap size={28} />
          <span className="sidebar__title">SRAMS</span>
        </div>
        <p className="sidebar__subtitle">Student Records & Attendance</p>
      </div>
      <nav className="sidebar__nav">
        <ul className="sidebar__nav-list">
          {navItems.map((item) => (
            <li key={item.path}>
              <NavLink
                to={item.path}
                className={({ isActive }) =>
                  `sidebar__nav-item ${isActive ? 'sidebar__nav-item--active' : ''}`
                }
                end={item.path === '/'}
              >
                <item.icon size={20} className="sidebar__nav-icon" />
                <span>{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="sidebar__footer">
        <p className="sidebar__version">v1.0.0</p>
      </div>
    </aside>
  );
}
