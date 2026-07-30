import { Link, useLocation } from "react-router-dom";
import { FolderKanban, Users } from "lucide-react";

function Sidebar() {
  const location = useLocation();
  const isProjectsActive = location.pathname.startsWith("/projects");
  const isUsersActive = location.pathname.startsWith("/users");

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">P</div>
        <span className="sidebar-logo-text">Planify</span>
      </div>

      <div className="sidebar-section">
        <div className="sidebar-section-label">MENU</div>
      </div>

      <nav className="sidebar-nav">
        <Link
          to="/projects"
          className={`sidebar-nav-item ${isProjectsActive ? "active" : ""}`}
        >
          <FolderKanban size={16} className="sidebar-nav-item-icon" />
          <span>Projects</span>
        </Link>
        <Link
          to="/users"
          className={`sidebar-nav-item ${isUsersActive ? "active" : ""}`}
        >
          <Users size={16} className="sidebar-nav-item-icon" />
          <span>Users</span>
        </Link>
      </nav>

      <div className="sidebar-section" style={{ marginTop: "24px" }}>
        <div className="sidebar-section-label">WORKSPACE</div>
      </div>

      <div className="sidebar-workspace">
        <div
          className="sidebar-workspace-avatar"
          style={{ backgroundColor: "#818CF8" }}
        >
          YO
        </div>
        <div className="sidebar-workspace-info">
          <div className="sidebar-workspace-name">You</div>
          <div className="sidebar-workspace-email">you@acme.com</div>
        </div>
        <span className="sidebar-workspace-menu">⋮</span>
      </div>
    </aside>
  );
}

export default Sidebar;
