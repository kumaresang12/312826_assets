import { Routes, Route, Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  BookOpen,
  CheckSquare,
  FileText,
  GraduationCap,
} from "lucide-react";
import Dashboard from "./components/Dashboard";
import Students from "./components/Students";
import Classes from "./components/Classes";
import Attendance from "./components/Attendance";
import Reports from "./components/Reports";

function App() {
  const location = useLocation();

  function isActive(path: string): boolean {
    return location.pathname === path;
  }

  return (
    <div className="app-layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">
              <GraduationCap size={24} />
            </div>
            <div className="sidebar-logo-text">
              AttendanceTrack
              <span>Student Management</span>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-title">Main Menu</div>
            <Link to="/" className={`nav-item ${isActive("/") ? "active" : ""}`}>
              <LayoutDashboard />
              Dashboard
            </Link>
            <Link
              to="/attendance"
              className={`nav-item ${isActive("/attendance") ? "active" : ""}`}
            >
              <CheckSquare />
              Mark Attendance
            </Link>
          </div>

          <div className="nav-section">
            <div className="nav-section-title">Management</div>
            <Link
              to="/students"
              className={`nav-item ${isActive("/students") ? "active" : ""}`}
            >
              <Users />
              Students
            </Link>
            <Link
              to="/classes"
              className={`nav-item ${isActive("/classes") ? "active" : ""}`}
            >
              <BookOpen />
              Classes
            </Link>
          </div>

          <div className="nav-section">
            <div className="nav-section-title">Analytics</div>
            <Link
              to="/reports"
              className={`nav-item ${isActive("/reports") ? "active" : ""}`}
            >
              <FileText />
              Reports
            </Link>
          </div>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/students" element={<Students />} />
          <Route path="/classes" element={<Classes />} />
          <Route path="/attendance" element={<Attendance />} />
          <Route path="/reports" element={<Reports />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
