import { Outlet, Link, useLocation } from "react-router-dom";
import { BASE } from "../api-client";

export default function Layout() {
  const location = useLocation();
  
  const isActive = (path: string) => {
    if (path === "/") {
      return location.pathname === "/";
    }
    return location.pathname.startsWith(path);
  };
  
  return (
    <div className="app-layout">
      {/* Sidebar */}
      <nav className="sidebar">
        <Link
          to="/"
          className={`sidebar-nav-item ${isActive("/") && !location.pathname.startsWith("/towers") ? "active" : ""}`}
          title="Dashboard"
        >
          <img
            src={`${BASE}/icons/bar-chart-square-01.svg`}
            alt="Dashboard"
            className="sidebar-icon"
            width={24}
            height={24}
          />
        </Link>
        
        <div className="sidebar-nav">
          <Link
            to="/towers"
            className={`sidebar-nav-item ${isActive("/towers") ? "active" : ""}`}
            title="Tower Registry"
          >
            <img
              src={`${BASE}/icons/building-04.svg`}
              alt="Tower Registry"
              className="sidebar-icon"
              width={24}
              height={24}
            />
          </Link>
          
          <Link
            to="/"
            className="sidebar-nav-item"
            title="Policies"
          >
            <img
              src={`${BASE}/icons/file-shield-03.svg`}
              alt="Policies"
              className="sidebar-icon"
              width={24}
              height={24}
            />
          </Link>
          
          <Link
            to="/"
            className="sidebar-nav-item"
            title="Users"
          >
            <img
              src={`${BASE}/icons/image-user-check.svg`}
              alt="Users"
              className="sidebar-icon"
              width={24}
              height={24}
            />
          </Link>
          
          <Link
            to="/"
            className="sidebar-nav-item"
            title="Settings"
          >
            <img
              src={`${BASE}/icons/settings-01.svg`}
              alt="Settings"
              className="sidebar-icon"
              width={24}
              height={24}
            />
          </Link>
        </div>
        
        <div className="sidebar-avatar" />
      </nav>
      
      {/* Main Content */}
      <main className="main-content">
        {/* Header */}
        <header className="header">
          <div className="header-brand">
            <img
              src={`${BASE}/icons/group-2061.svg`}
              alt="Logo"
              width={24}
              height={24}
            />
            <span className="header-brand-text">
              <span>RE</span>INVENTION.AI
            </span>
          </div>
          
          <div className="header-actions">
            <button className="header-action-btn" type="button">
              <img
                src={`${BASE}/icons/search-lg-1.svg`}
                alt="Search"
                className="header-action-icon"
                width={20}
                height={20}
              />
            </button>
            <button className="header-action-btn" type="button">
              <img
                src={`${BASE}/icons/moon-01.svg`}
                alt="Theme"
                className="header-action-icon"
                width={20}
                height={20}
              />
            </button>
            <button className="header-action-btn" type="button">
              <img
                src={`${BASE}/icons/bell-01.svg`}
                alt="Notifications"
                className="header-action-icon"
                width={20}
                height={20}
              />
              <span className="notification-dot" />
            </button>
          </div>
        </header>
        
        {/* Page Content */}
        <div className="page-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
