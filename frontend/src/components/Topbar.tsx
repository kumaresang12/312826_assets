import { useState } from "react";
import { Search, Bell, LogOut, User as UserIcon, Settings } from "lucide-react";
import type { User } from "../types";

interface TopbarProps {
  title: string;
  user: User;
  onLogout: () => void;
}

export default function Topbar({ title, user, onLogout }: TopbarProps) {
  const [showUserMenu, setShowUserMenu] = useState(false);

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <h1 className="page-title">{title}</h1>
      </div>

      <div className="topbar-right">
        <div className="topbar-search">
          <Search />
          <input type="text" placeholder="Search requests..." />
        </div>

        <button className="notification-btn" title="Notifications">
          <Bell size={20} />
          <span className="notification-badge" />
        </button>

        <div className="dropdown">
          <button
            className="user-menu"
            onClick={() => setShowUserMenu(!showUserMenu)}
          >
            <div className="user-avatar">{getInitials(user.name)}</div>
            <div className="user-info">
              <div className="user-name">{user.name}</div>
              <div className="user-role">{user.role}</div>
            </div>
          </button>

          {showUserMenu && (
            <div className="dropdown-menu">
              <div className="dropdown-item">
                <UserIcon size={16} />
                Profile
              </div>
              <div className="dropdown-item">
                <Settings size={16} />
                Settings
              </div>
              <div className="dropdown-divider" />
              <div className="dropdown-item danger" onClick={onLogout}>
                <LogOut size={16} />
                Sign Out
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
