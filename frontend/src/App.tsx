import { Routes, Route, Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  FileText,
  Users,
  ClipboardList,
  Settings,
  HelpCircle,
  Bell,
  Zap,
} from "lucide-react";
import Dashboard from "./components/Dashboard";
import Reports from "./components/Reports";
import AssignEmployee from "./components/AssignEmployee";
import Worklist from "./components/Worklist";

function App() {
  const location = useLocation();

  const isActive = (path: string) => {
    if (path === "/") {
      return location.pathname === "/" || location.pathname === "/dashboard";
    }
    return location.pathname.startsWith(path);
  };

  return (
    <div className="app-layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">
              <Zap size={20} />
            </div>
            <span className="sidebar-logo-text">ServiceDesk</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-title">Main Menu</div>
            <Link to="/" className={`nav-link ${isActive("/") && !isActive("/worklist") && !isActive("/reports") && !isActive("/assign") ? "active" : ""}`}>
              <LayoutDashboard className="nav-link-icon" />
              Dashboard
            </Link>
            <Link to="/worklist" className={`nav-link ${isActive("/worklist") ? "active" : ""}`}>
              <ClipboardList className="nav-link-icon" />
              Worklist
            </Link>
            <Link to="/reports" className={`nav-link ${isActive("/reports") ? "active" : ""}`}>
              <FileText className="nav-link-icon" />
              Reports
            </Link>
            <Link to="/assign/INC-1042" className={`nav-link ${isActive("/assign") ? "active" : ""}`}>
              <Users className="nav-link-icon" />
              Assign Employee
            </Link>
          </div>

          <div className="nav-section">
            <div className="nav-section-title">Settings</div>
            <Link to="/settings" className="nav-link">
              <Settings className="nav-link-icon" />
              Settings
            </Link>
            <Link to="/help" className="nav-link">
              <HelpCircle className="nav-link-icon" />
              Help & Support
            </Link>
          </div>
        </nav>

        <div className="sidebar-footer">
          <div className="user-profile">
            <div className="user-avatar">MH</div>
            <div className="user-info">
              <div className="user-name">Matthew Hogger</div>
              <div className="user-role">Solution Architect</div>
            </div>
            <button className="btn btn-ghost btn-icon" title="Notifications">
              <Bell size={18} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/worklist" element={<Worklist />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/assign/:ticketId" element={<AssignEmployee />} />
          <Route path="/settings" element={<PlaceholderPage title="Settings" />} />
          <Route path="/help" element={<PlaceholderPage title="Help & Support" />} />
        </Routes>
      </main>
    </div>
  );
}

function PlaceholderPage({ title }: { title: string }) {
  return (
    <>
      <header className="page-header">
        <div>
          <h1 className="page-title">{title}</h1>
        </div>
      </header>
      <div className="page-content">
        <div className="card">
          <div className="card-body">
            <div className="empty-state">
              <div className="empty-state-title">Coming Soon</div>
              <p className="empty-state-text">This page is under development.</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default App;
