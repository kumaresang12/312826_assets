import { Routes, Route, Link, useLocation } from "react-router-dom";
import { Ticket, Users, LayoutDashboard, BarChart3, Settings } from "lucide-react";
import RequestsList from "./components/RequestsList";
import RaiseRequest from "./components/RaiseRequest";
import AssignEmployee from "./components/AssignEmployee";
import Dashboard from "./components/Dashboard";
import EmployeeProfiles from "./components/EmployeeProfiles";
import Reports from "./components/Reports";
import { useState, useEffect } from "react";
import { getRequests } from "./api-client";

function App() {
  const location = useLocation();
  const [requestCount, setRequestCount] = useState(0);

  useEffect(() => {
    getRequests().then((data) => {
      setRequestCount(data.total);
    }).catch(console.error);
  }, []);

  const isActive = (path: string) => {
    if (path === "/") {
      return location.pathname === "/" || location.pathname.startsWith("/requests");
    }
    return location.pathname.startsWith(path);
  };

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">SR</div>
          <span className="sidebar-brand">ServiceDesk</span>
        </div>
        
        <div className="sidebar-section-label">MAIN</div>
        
        <nav className="sidebar-nav">
          <Link to="/" className={`nav-item ${isActive("/") ? "active" : ""}`}>
            <Ticket size={16} className="nav-icon" />
            <span>Requests</span>
            {requestCount > 0 && <span className="nav-badge">{requestCount}</span>}
          </Link>
          
          <Link to="/employees" className={`nav-item ${isActive("/employees") ? "active" : ""}`}>
            <Users size={16} className="nav-icon" />
            <span>Employees</span>
          </Link>
          
          <Link to="/dashboard" className={`nav-item ${isActive("/dashboard") ? "active" : ""}`}>
            <LayoutDashboard size={16} className="nav-icon" />
            <span>Dashboard</span>
          </Link>
          
          <Link to="/reports" className={`nav-item ${isActive("/reports") ? "active" : ""}`}>
            <BarChart3 size={16} className="nav-icon" />
            <span>Reports</span>
          </Link>
          
          <Link to="/settings" className={`nav-item ${isActive("/settings") ? "active" : ""}`}>
            <Settings size={16} className="nav-icon" />
            <span>Settings</span>
          </Link>
        </nav>
        
        <div className="sidebar-footer">
          <div className="user-avatar">AD</div>
          <div className="user-info">
            <span className="user-name">Admin</span>
            <span className="user-email">admin@desk.com</span>
          </div>
        </div>
      </aside>
      
      <main className="main-content">
        <Routes>
          <Route path="/" element={<RequestsList />} />
          <Route path="/requests" element={<RequestsList />} />
          <Route path="/requests/new" element={<RaiseRequest />} />
          <Route path="/requests/:id" element={<AssignEmployee />} />
          <Route path="/employees" element={<EmployeeProfiles />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/settings" element={<SettingsPlaceholder />} />
        </Routes>
      </main>
    </div>
  );
}

function SettingsPlaceholder() {
  return (
    <>
      <header className="page-header">
        <h1 className="page-title">Settings</h1>
      </header>
      <div className="page-body">
        <div className="empty-state">
          <Settings size={48} className="empty-state-icon" />
          <p className="empty-state-text">Settings page coming soon</p>
        </div>
      </div>
    </>
  );
}

export default App;
