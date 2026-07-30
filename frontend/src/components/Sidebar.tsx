import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  PlusCircle,
  ClipboardList,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
} from "lucide-react";
import type { UserRole } from "../types";

interface SidebarProps {
  userRole: UserRole;
  collapsed: boolean;
  onToggle: () => void;
}

interface NavItem {
  path: string;
  label: string;
  icon: React.ReactNode;
  roles: UserRole[];
}

const navItems: NavItem[] = [
  {
    path: "/",
    label: "Dashboard",
    icon: <LayoutDashboard />,
    roles: ["employee", "agent", "admin"],
  },
  {
    path: "/new-request",
    label: "New Request",
    icon: <PlusCircle />,
    roles: ["employee", "agent", "admin"],
  },
  {
    path: "/requests",
    label: "All Requests",
    icon: <ClipboardList />,
    roles: ["employee", "agent", "admin"],
  },
  {
    path: "/reports",
    label: "Reports",
    icon: <BarChart3 />,
    roles: ["agent", "admin"],
  },
  {
    path: "/settings",
    label: "Settings",
    icon: <Settings />,
    roles: ["admin"],
  },
];

export default function Sidebar({ userRole, collapsed, onToggle }: SidebarProps) {
  const location = useLocation();

  const visibleItems = navItems.filter((item) => item.roles.includes(userRole));

  const isActive = (path: string) => {
    if (path === "/") {
      return location.pathname === "/";
    }
    return location.pathname.startsWith(path);
  };

  return (
    <aside className={`sidebar ${collapsed ? "collapsed" : ""}`}>
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <ClipboardCheck />
        </div>
        <span className="sidebar-brand">Service Tracker</span>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section">
          <div className="nav-section-title">Menu</div>
          {visibleItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-item ${isActive(item.path) ? "active" : ""}`}
            >
              {item.icon}
              <span>{item.label}</span>
            </Link>
          ))}
        </div>
      </nav>

      <div className="sidebar-footer">
        <button className="sidebar-toggle" onClick={onToggle}>
          {collapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
        </button>
      </div>
    </aside>
  );
}
