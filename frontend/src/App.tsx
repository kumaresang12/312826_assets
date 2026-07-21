import { Routes, Route, Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  ClipboardCheck,
  BarChart3,
  GraduationCap,
} from 'lucide-react';

import Dashboard from './components/Dashboard';
import StudentList from './components/StudentList';
import ClassList from './components/ClassList';
import AttendanceMarking from './components/AttendanceMarking';
import Reports from './components/Reports';

function App() {
  const location = useLocation();

  const navItems = [
    { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/attendance', icon: ClipboardCheck, label: 'Mark Attendance' },
    { path: '/students', icon: Users, label: 'Students' },
    { path: '/classes', icon: BookOpen, label: 'Classes' },
    { path: '/reports', icon: BarChart3, label: 'Reports' },
  ];

  const getPageTitle = () => {
    switch (location.pathname) {
      case '/':
        return 'Dashboard';
      case '/attendance':
        return 'Mark Attendance';
      case '/students':
        return 'Student Management';
      case '/classes':
        return 'Class Management';
      case '/reports':
        return 'Reports';
      default:
        return 'Student Records Management';
    }
  };

  return (
    <div className="app-container">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">
              <GraduationCap />
            </div>
            <div>
              <div className="sidebar-logo-text">Student Records</div>
              <div className="sidebar-logo-subtext">Attendance Tracking</div>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-title">Main Menu</div>
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
              >
                <item.icon />
                <span className="nav-item-text">{item.label}</span>
              </Link>
            ))}
          </div>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <header className="top-header">
          <h1 className="header-title">{getPageTitle()}</h1>
          <div className="header-actions">
            <div className="avatar">AD</div>
          </div>
        </header>

        <div className="page-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/attendance" element={<AttendanceMarking />} />
            <Route path="/students" element={<StudentList />} />
            <Route path="/classes" element={<ClassList />} />
            <Route path="/reports" element={<Reports />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

export default App;
