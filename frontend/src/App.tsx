import { Routes, Route, Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  BookOpen,
  ClipboardCheck,
  FileBarChart,
  GraduationCap,
} from "lucide-react";
import Dashboard from "./components/Dashboard";
import StudentsPage from "./components/StudentsPage";
import ClassesPage from "./components/ClassesPage";
import AttendancePage from "./components/AttendancePage";
import ReportsPage from "./components/ReportsPage";

function App() {
  const location = useLocation();

  const navItems = [
    { path: "/", icon: LayoutDashboard, label: "Dashboard" },
    { path: "/students", icon: Users, label: "Students" },
    { path: "/classes", icon: BookOpen, label: "Classes" },
    { path: "/attendance", icon: ClipboardCheck, label: "Attendance" },
    { path: "/reports", icon: FileBarChart, label: "Reports" },
  ];

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === "/") return "Dashboard";
    if (path.startsWith("/students")) return "Students";
    if (path.startsWith("/classes")) return "Classes";
    if (path.startsWith("/attendance")) return "Attendance";
    if (path.startsWith("/reports")) return "Reports";
    return "Student Attendance";
  };

  return (
    <div className="app-layout">
      {/* Sidebar */}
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
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`nav-link ${
                  location.pathname === item.path ||
                  (item.path !== "/" && location.pathname.startsWith(item.path))
                    ? "active"
                    : ""
                }`}
              >
                <item.icon className="nav-link-icon" size={20} />
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <header className="header">
          <h1 className="header-title">{getPageTitle()}</h1>
        </header>
        <div className="page-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/students" element={<StudentsPage />} />
            <Route path="/classes" element={<ClassesPage />} />
            <Route path="/attendance" element={<AttendancePage />} />
            <Route path="/reports" element={<ReportsPage />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

export default App;
