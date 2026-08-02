import { Link, useLocation } from "react-router-dom";

interface NavItem {
  path: string;
  label: string;
  icon: string;
  badge?: number;
}

const navItems: NavItem[] = [
  { path: "/requests", label: "Requests", icon: "🎫", badge: 12 },
  { path: "/employees", label: "Employees", icon: "👤" },
  { path: "/dashboard", label: "Dashboard", icon: "📊" },
  { path: "/reports", label: "Reports", icon: "📈" },
  { path: "/worklist", label: "My Worklist", icon: "📋" },
];

export default function Sidebar() {
  const location = useLocation();

  return (
    <aside className="app-sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">SR</div>
        <span className="sidebar-logo-text">ServiceDesk</span>
      </div>

      <div className="sidebar-section-label">MAIN</div>

      <nav className="sidebar-nav">
        {navItems.map((item) => {
          const isActive =
            location.pathname === item.path ||
            (item.path === "/requests" && location.pathname === "/") ||
            location.pathname.startsWith(item.path + "/");

          return (
            <Link
              key={item.path}
              to={item.path}
              className={`sidebar-nav-item ${isActive ? "active" : ""}`}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
              {item.badge !== undefined && (
                <span className="nav-badge">{item.badge}</span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="sidebar-user">
        <div className="sidebar-user-avatar">AD</div>
        <div className="sidebar-user-info">
          <span className="sidebar-user-name">Admin</span>
          <span className="sidebar-user-email">admin@desk.com</span>
        </div>
      </div>
    </aside>
  );
}
