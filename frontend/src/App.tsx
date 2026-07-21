import { Routes, Route, Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  ClipboardCheck,
  History,
  GraduationCap,
} from 'lucide-react';
import Dashboard from './components/Dashboard';
import StudentList from './components/StudentList';
import ClassList from './components/ClassList';
import AttendanceMarking from './components/AttendanceMarking';
import AttendanceHistory from './components/AttendanceHistory';

const navItems = [
  {
    section: 'Main',
    items: [
      { path: '/', label: 'Dashboard', icon: LayoutDashboard },
      { path: '/attendance', label: 'Mark Attendance', icon: ClipboardCheck },
      { path: '/history', label: 'Attendance History', icon: History },
    ],
  },
  {
    section: 'Management',
    items: [
      { path: '/students', label: 'Students', icon: Users },
      { path: '/classes', label: 'Classes', icon: BookOpen },
    ],
  },
];

export default function App() {
  const location = useLocation();

  return (
    <div className="app-layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">
              <GraduationCap size={24} />
            </div>
            <div>
              <div className="sidebar-logo-text">EduTrack</div>
              <div className="sidebar-logo-subtext">Attendance System</div>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((section) => (
            <div key={section.section} className="nav-section">
              <div className="nav-section-title">{section.section}</div>
              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`nav-link ${isActive ? 'active' : ''}`}
                  >
                    <Icon size={20} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/students" element={<StudentList />} />
          <Route path="/classes" element={<ClassList />} />
          <Route path="/attendance" element={<AttendanceMarking />} />
          <Route path="/history" element={<AttendanceHistory />} />
        </Routes>
      </main>
    </div>
  );
}
