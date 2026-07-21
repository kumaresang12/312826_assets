import { Outlet, NavLink, useLocation } from "react-router-dom";
import { LayoutGrid, Users } from "lucide-react";
import { BASE } from "../api-client";

export function Layout() {
  const location = useLocation();

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">
            <img 
              src={`${BASE}/icons/vector-23.svg`} 
              alt="Planify" 
              width="28" 
              height="28" 
              style={{ display: 'block' }}
            />
          </div>
          <span className="sidebar-logo-text">Planify</span>
        </div>

        <div className="sidebar-section">
          <div className="sidebar-section-title">MENU</div>
          <nav className="sidebar-nav">
            <NavLink
              to="/projects"
              className={({ isActive }) =>
                `sidebar-link ${isActive || location.pathname.startsWith("/projects") ? "active" : ""}`
              }
            >
              <LayoutGrid size={14} className="sidebar-link-icon" />
              <span>Projects</span>
            </NavLink>
            <NavLink
              to="/users"
              className={({ isActive }) =>
                `sidebar-link ${isActive || location.pathname.startsWith("/users") ? "active" : ""}`
              }
            >
              <Users size={14} className="sidebar-link-icon" />
              <span>Users</span>
            </NavLink>
          </nav>
        </div>

        <div className="sidebar-section">
          <div className="sidebar-section-title">WORKSPACE</div>
        </div>

        <div className="sidebar-user">
          <div
            className="avatar avatar-lg"
            style={{ backgroundColor: "#818CF8" }}
          >
            YO
          </div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">You</div>
            <div className="sidebar-user-email">you@acme.com</div>
          </div>
          <span className="sidebar-user-menu">⋮</span>
        </div>
      </aside>

      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
