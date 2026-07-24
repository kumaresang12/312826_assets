import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  FileText,
  FolderOpen,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  PlusCircle,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const { user } = useAuth();

  const navItems = [
    { 
      to: "/dashboard", 
      icon: LayoutDashboard, 
      label: "Dashboard",
      roles: ["Employee", "Agent", "Admin"]
    },
    { 
      to: "/requests/new", 
      icon: PlusCircle, 
      label: "New Request",
      roles: ["Employee", "Agent", "Admin"]
    },
    { 
      to: "/my-requests", 
      icon: FolderOpen, 
      label: "My Requests",
      roles: ["Employee"]
    },
    { 
      to: "/requests", 
      icon: FileText, 
      label: "All Requests",
      roles: ["Agent", "Admin"]
    },
    { 
      to: "/reports", 
      icon: BarChart3, 
      label: "Reports",
      roles: ["Admin"]
    },
    { 
      to: "/settings", 
      icon: Settings, 
      label: "Settings",
      roles: ["Admin"]
    },
  ];

  const filteredNavItems = navItems.filter(
    (item) => user && item.roles.includes(user.role)
  );

  return (
    <aside className={`sidebar ${collapsed ? "collapsed" : ""}`}>
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <FileText size={24} className="logo-icon" />
          {!collapsed && <span className="logo-text">Service Request Tracker</span>}
        </div>
      </div>

      <nav className="sidebar-nav">
        {filteredNavItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "active" : ""}`
            }
          >
            <item.icon size={20} />
            {!collapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      <button className="sidebar-toggle" onClick={onToggle}>
        {collapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
      </button>
    </aside>
  );
}
