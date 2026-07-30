import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  PlusCircle,
  List,
  FileText,
  BarChart3,
  Settings,
  LogOut,
  Monitor,
} from "lucide-react";
import { User } from "../types";

interface SidebarProps {
  user: User;
  onLogout: () => void;
}

export default function Sidebar({ user, onLogout }: SidebarProps) {
  const location = useLocation();
  const isActive = (path: string) => location.pathname === path;

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  const navItems = [
    { path: "/", icon: LayoutDashboard, label: "Dashboard", roles: ["employee", "agent", "admin"] },
    { path: "/new-request", icon: PlusCircle, label: "New Request", roles: ["employee", "agent", "admin"] },
    { path: "/requests", icon: List, label: "All Requests", roles: ["agent", "admin"] },
    { path: "/my-requests", icon: FileText, label: "My Requests", roles: ["employee"] },
    { path: "/reports", icon: BarChart3, label: "Reports", roles: ["admin"] },
    { path: "/settings", icon: Settings, label: "Settings", roles: ["admin"] },
  ];

  const filteredNavItems = navItems.filter((item) =>
    item.roles.includes(user.role)
  );

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <Monitor />
        </div>
        <span className="sidebar-logo-text">IT Service Desk</span>
      </div>

      <nav className="sidebar-nav">
        {filteredNavItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`sidebar-nav-item ${isActive(item.path) ? "active" : ""}`}
          >
            <item.icon />
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>

      <div className="sidebar-user">
        <div className="sidebar-user-avatar">
          {getInitials(user.first_name, user.last_name)}
        </div>
        <div className="sidebar-user-info">
          <div className="sidebar-user-name">
            {user.first_name} {user.last_name}
          </div>
          <div className="sidebar-user-role">{user.role}</div>
        </div>
      </div>

      <div style={{ padding: "var(--spacing-4) var(--spacing-5)", borderTop: "1px solid var(--color-gray-700)" }}>
        <button
          className="sidebar-nav-item"
          onClick={onLogout}
          style={{ width: "100%", border: "none", background: "transparent", cursor: "pointer" }}
        >
          <LogOut />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
