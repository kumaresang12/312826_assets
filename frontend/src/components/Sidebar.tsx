import { Link, useLocation } from "react-router-dom";
import { FolderKanban, Users } from "lucide-react";

function Sidebar() {
  const location = useLocation();
  
  const isProjectsActive = location.pathname.startsWith("/projects");
  const isUsersActive = location.pathname.startsWith("/users");

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">P</div>
        <span className="sidebar-title">Planify</span>
      </div>

      <div className="sidebar-section">
        <div className="sidebar-section-title">MENU</div>
        <nav className="sidebar-menu">
          <Link
            to="/projects"
            className={`sidebar-menu-item ${isProjectsActive ? "active" : ""}`}
          >
            <FolderKanban size={16} className="sidebar-menu-icon" />
            <span className="sidebar-menu-label">Projects</span>
          </Link>
          <Link
            to="/users"
            className={`sidebar-menu-item ${isUsersActive ? "active" : ""}`}
          >
            <Users size={16} className="sidebar-menu-icon" />
            <span className="sidebar-menu-label">Users</span>
          </Link>
        </nav>
      </div>

      <div className="sidebar-section" style={{ marginTop: "16px" }}>
        <div className="sidebar-section-title">WORKSPACE</div>
      </div>

      <div className="sidebar-workspace">
        <div className="sidebar-user">
          <div
            className="sidebar-user-avatar"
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
      </div>
    </aside>
  );
}

export default Sidebar;
