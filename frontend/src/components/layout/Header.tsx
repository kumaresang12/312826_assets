import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Bell, ChevronDown, LogOut, User, Settings } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showDropdown, setShowDropdown] = useState(false);
  const [notificationCount] = useState(3);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const formatRole = (role: string) => {
    return role.charAt(0).toUpperCase() + role.slice(1);
  };

  return (
    <header className="header">
      <div className="header-left">
        <div className="header-search">
          <Search className="header-search-icon" />
          <input
            type="text"
            placeholder="Search students, classes..."
            className="header-search-input"
          />
        </div>
      </div>

      <div className="header-right">
        <Link to="/notifications" className="header-icon-btn">
          <Bell size={20} />
          {notificationCount > 0 && (
            <span className="badge">{notificationCount}</span>
          )}
        </Link>

        <div
          className={`dropdown ${showDropdown ? 'open' : ''}`}
          onMouseEnter={() => setShowDropdown(true)}
          onMouseLeave={() => setShowDropdown(false)}
        >
          <div className="user-menu">
            <div className="user-avatar">
              {user ? getInitials(user.name) : '??'}
            </div>
            <div className="user-info">
              <span className="user-name">{user?.name || 'User'}</span>
              <span className="user-role">{user ? formatRole(user.role) : ''}</span>
            </div>
            <ChevronDown size={16} />
          </div>

          <div className="dropdown-menu">
            <Link to="/profile" className="dropdown-item">
              <User className="dropdown-item-icon" />
              <span>Profile</span>
            </Link>
            <Link to="/settings" className="dropdown-item">
              <Settings className="dropdown-item-icon" />
              <span>Settings</span>
            </Link>
            <div className="dropdown-divider" />
            <button onClick={handleLogout} className="dropdown-item">
              <LogOut className="dropdown-item-icon" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
