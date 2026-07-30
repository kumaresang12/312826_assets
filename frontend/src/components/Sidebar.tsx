import { Link, useLocation } from "react-router-dom";
import { BASE } from "../api-client";

const navItems = [
  { path: "/dashboard", label: "Dashboard", icon: "svg-24.svg" },
  { path: "/worklist", label: "Worklist", icon: "svg-25.svg" },
  { path: "/marketplace", label: "Marketplace", icon: "svg-26.svg" },
  { path: "/projects", label: "Projects", icon: "svg-27.svg" },
  { path: "/favorites", label: "Favorites", icon: "svg-28.svg" },
];

const projects = [
  { id: "1", name: "Technology Rein…" },
  { id: "2", name: "Technology Reinve…" },
  { id: "3", name: "Technology Reinve…" },
];

const recentChats = [
  { id: "1", name: "Technology Reinve…" },
  { id: "2", name: "Technology Reinve…" },
  { id: "3", name: "Technology Reinve…" },
];

export default function Sidebar() {
  const location = useLocation();
  const currentPath = location.pathname === "/" ? "/worklist" : location.pathname;

  return (
    <aside className="sidebar">
      {/* New Chat Button */}
      <div className="sidebar-new-chat">
        <button className="new-chat-btn" type="button">
          <div className="new-chat-icon">
            <div
              style={{
                width: "34px",
                height: "34px",
                borderRadius: "50%",
                background: "linear-gradient(135deg, #64C4BC 0%, #C09559 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <span style={{ color: "#fff", fontSize: "16px" }}>✨</span>
            </div>
          </div>
          <span className="new-chat-text">New Chat</span>
        </button>
      </div>

      {/* Main Navigation */}
      <nav className="nav-section">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`nav-item ${currentPath === item.path ? "active" : ""}`}
          >
            <div className="nav-item-icon">
              <img
                src={`${BASE}/icons/${item.icon}`}
                alt=""
                width="22"
                height="22"
              />
            </div>
            <span className="nav-item-text">{item.label}</span>
          </Link>
        ))}
      </nav>

      {/* Scrollable Content */}
      <div className="sidebar-content">
        <div className="sidebar-divider" />

        {/* Projects Section */}
        <div className="sidebar-section">
          <div className="sidebar-section-header">
            <span className="sidebar-section-title">Projects</span>
            <img
              src={`${BASE}/icons/svg-29.svg`}
              alt=""
              className="sidebar-section-toggle"
              width="14"
              height="14"
            />
          </div>
          <div className="sidebar-list">
            <button className="sidebar-list-item" type="button">
              <img
                src={`${BASE}/icons/svg-30.svg`}
                alt=""
                width="18"
                height="18"
              />
              <span>Create Project</span>
            </button>
            {projects.map((project) => (
              <button key={project.id} className="sidebar-list-item" type="button">
                <img
                  src={`${BASE}/icons/svg-31.svg`}
                  alt=""
                  width="18"
                  height="18"
                />
                <span>{project.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="sidebar-divider" />

        {/* Recent Chats Section */}
        <div className="sidebar-section">
          <div className="sidebar-section-header">
            <span className="sidebar-section-title">Recent Chats</span>
            <img
              src={`${BASE}/icons/svg-29.svg`}
              alt=""
              className="sidebar-section-toggle"
              width="14"
              height="14"
            />
          </div>
          <div className="sidebar-list">
            <button className="sidebar-list-item" type="button">
              <img
                src={`${BASE}/icons/svg-39.svg`}
                alt=""
                width="18"
                height="18"
              />
              <span>Start new chat</span>
            </button>
            {recentChats.map((chat) => (
              <button key={chat.id} className="sidebar-list-item" type="button">
                <img
                  src={`${BASE}/icons/svg-40.svg`}
                  alt=""
                  width="18"
                  height="18"
                />
                <span>{chat.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="sidebar-divider" />

        {/* Archives Section */}
        <div className="sidebar-section">
          <div className="sidebar-section-header">
            <span className="sidebar-section-title">Archives</span>
            <img
              src={`${BASE}/icons/svg-46.svg`}
              alt=""
              className="sidebar-section-toggle"
              width="14"
              height="14"
            />
          </div>
        </div>
      </div>

      {/* User Profile */}
      <div className="sidebar-user">
        <div className="user-profile">
          <div className="user-avatar">
            <div
              className="user-avatar-img"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "#F3F5F7",
                fontSize: "16px",
                fontWeight: 500,
                color: "#1B203C",
              }}
            >
              MH
            </div>
            <span className="user-avatar-status" />
          </div>
          <div className="user-info">
            <div className="user-name">Matthew Hogger</div>
            <div className="user-role">Solution Architect</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
