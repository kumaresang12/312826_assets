/**
 * Student Attendance Tracker - Main App Component
 */

import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import { Users, Calendar, GraduationCap } from 'lucide-react';
import StudentList from './components/StudentList';
import AttendancePage from './components/Attendance';

function AppLayout() {
  return (
    <div className="app-layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">
              <GraduationCap size={20} />
            </div>
            <span className="sidebar-logo-text">Attendance Tracker</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          <NavLink
            to="/students"
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            <Users className="nav-item-icon" size={20} />
            Student List
          </NavLink>
          <NavLink
            to="/attendance"
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            <Calendar className="nav-item-icon" size={20} />
            Attendance
          </NavLink>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <Routes>
          <Route path="/students" element={<StudentList />} />
          <Route path="/attendance" element={<AttendancePage />} />
          <Route path="*" element={<Navigate to="/students" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

  return (
    <BrowserRouter basename={basename}>
      <AppLayout />
    </BrowserRouter>
  );
}
