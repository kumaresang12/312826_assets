import { Link, useLocation } from "react-router-dom";
import {
  HelpCircle,
  LayoutDashboard,
  PlusCircle,
  List,
  BarChart3,
  Settings,
  LogOut,
  Bell,
} from "lucide-react";
import type { User } from "../types";

interface LayoutProps {
  user: User;
  onLogout: () => void;
  children: React.ReactNode;
}

export default function Layout({ user, onLogout, children }: LayoutProps) {
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === "/") return "Dashboard";
    if (path === "/new-request") return "New Request";
    if (path === "/requests") return "All Requests";
    if (path.startsWith("/requests/")) return "Request Details";
    if (path === "/reports") return "Reports";
    if (path === "/settings") return "Settings";
    return "HelpDesk Portal";
  };

  const canAccessReports = user.role === "agent" || user.role === "admin";
  const canAccessSettings = user.role === "admin";

  return (
    <div className="app-layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <Link to="/" className="sidebar-logo">
            <HelpCircle />
            <span>HelpDesk Portal</span>
          </Link>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section">
            <Link
              to="/"
              className={`nav-item ${isActive("/") ? "active" : ""}`}
            >
              <LayoutDashboard />
              <span>Dashboard</span>
            </Link>

            <Link
              to="/new-request"
              className={`nav-item ${isActive("/new-request") ? "active" : ""}`}
            >
              <PlusCircle />
              <span>New Request</span>
            </Link>

            <Link
              to="/requests"
              className={`nav-item ${isActive("/requests") ? "active" : ""}`}
            >
              <List />
              <span>All Requests</span>
            </Link>
          </div>

          {(canAccessReports || canAccessSettings) && (
            <div className="nav-section">
              <div className="nav-section-title">Management</div>

              {canAccessReports && (
                <Link
                  to="/reports"
                  className={`nav-item ${isActive("/reports") ? "active" : ""}`}
                >
                  <BarChart3 />
                  <span>Reports</span>
                </Link>
              )}

              {canAccessSettings && (
                <Link
                  to="/settings"
                  className={`nav-item ${isActive("/settings") ? "active" : ""}`}
                >
                  <Settings />
                  <span>Settings</span>
                </Link>
              )}
            </div>
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="user-profile">
            <div className="user-avatar">
              {getInitials(user.first_name, user.last_name)}
            </div>
            <div className="user-info">
              <div className="user-name">
                {user.first_name} {user.last_name}
              </div>
              <div className="user-role">{user.role}</div>
            </div>
          </div>
          <button
            className="nav-item"
            onClick={onLogout}
            style={{ width: "100%", marginTop: "8px" }}
          >
            <LogOut />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <div className="breadcrumb">
              <span>HelpDesk</span>
              <span className="breadcrumb-separator">/</span>
              <span className="breadcrumb-current">{getPageTitle()}</span>
            </div>
          </div>

          <div className="topbar-right">
            <button className="btn btn-icon btn-ghost">
              <Bell size={20} />
            </button>
            <div className="user-avatar" style={{ width: 36, height: 36 }}>
              {getInitials(user.first_name, user.last_name)}
            </div>
          </div>
        </header>

        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}
