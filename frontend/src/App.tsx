import { Routes, Route, Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  ClipboardCheck,
  FileBarChart,
  History,
  GraduationCap,
} from 'lucide-react';
import Dashboard from './components/Dashboard';
import Students from './components/Students';
import Classes from './components/Classes';
import MarkAttendance from './components/MarkAttendance';
import Reports from './components/Reports';
import AttendanceHistory from './components/AttendanceHistory';

function App() {
  const location = useLocation();

  const navItems = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/students', label: 'Students', icon: Users },
    { path: '/classes', label: 'Classes', icon: BookOpen },
    { path: '/attendance', label: 'Mark Attendance', icon: ClipboardCheck },
    { path: '/history', label: 'Attendance History', icon: History },
    { path: '/reports', label: 'Reports', icon: FileBarChart },
  ];

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">
              <GraduationCap size={24} />
            </div>
            <span className="sidebar-logo-text">AttendTrack</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-title">Main Menu</div>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`nav-link ${isActive ? 'active' : ''}`}
                >
                  <Icon className="nav-link-icon" size={20} />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>
      </aside>
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/students" element={<Students />} />
          <Route path="/classes" element={<Classes />} />
          <Route path="/attendance" element={<MarkAttendance />} />
          <Route path="/history" element={<AttendanceHistory />} />
          <Route path="/reports" element={<Reports />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
