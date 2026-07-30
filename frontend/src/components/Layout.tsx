import { useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../App';
import {
  Home,
  List,
  PlusCircle,
  BarChart3,
  Settings,
  Bell,
  Search,
  LogOut,
  User,
  ChevronDown,
  Users,
  Clock,
  Tag,
  ClipboardList
} from 'lucide-react';

interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  path: string;
  roles: string[];
  children?: NavItem[];
}

const navigationItems: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <Home />, path: '/', roles: ['employee', 'agent', 'admin'] },
  { id: 'new-request', label: 'New Request', icon: <PlusCircle />, path: '/requests/new', roles: ['employee', 'admin'] },
  { id: 'all-requests', label: 'All Requests', icon: <List />, path: '/requests', roles: ['employee', 'agent', 'admin'] },
  { id: 'reports', label: 'Reports', icon: <BarChart3 />, path: '/reports', roles: ['agent', 'admin'] },
];

const settingsItems: NavItem[] = [
  { id: 'settings-users', label: 'User Management', icon: <Users />, path: '/settings/users', roles: ['admin'] },
  { id: 'settings-sla', label: 'SLA Configuration', icon: <Clock />, path: '/settings/sla', roles: ['admin'] },
  { id: 'settings-categories', label: 'Categories', icon: <Tag />, path: '/settings/categories', roles: ['admin'] },
  { id: 'settings-notifications', label: 'Notifications', icon: <Bell />, path: '/settings/notifications', roles: ['admin'] },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const filteredNavItems = navigationItems.filter(item => 
    user && item.roles.includes(user.role)
  );

  const filteredSettingsItems = settingsItems.filter(item =>
    user && item.roles.includes(user.role)
  );

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  const userInitials = user ? `${user.first_name[0]}${user.last_name[0]}` : '';

  return (
    <div className="app-layout authenticated">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <ClipboardList />
            <span>Service Tracker</span>
          </div>
        </div>
        
        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-title">Main Menu</div>
            {filteredNavItems.map(item => (
              <Link
                key={item.id}
                to={item.path}
                className={`nav-item ${isActive(item.path) ? 'active' : ''}`}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            ))}
          </div>
          
          {filteredSettingsItems.length > 0 && (
            <div className="nav-section">
              <div className="nav-section-title">Settings</div>
              {filteredSettingsItems.map(item => (
                <Link
                  key={item.id}
                  to={item.path}
                  className={`nav-item ${isActive(item.path) ? 'active' : ''}`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              ))}
            </div>
          )}
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="main-wrapper">
        {/* Topbar */}
        <header className="topbar">
          <div className="topbar-search">
            <Search />
            <input type="text" placeholder="Search requests..." />
          </div>
          
          <div className="topbar-actions">
            <button className="notification-btn">
              <Bell />
              <span className="notification-badge">3</span>
            </button>
            
            <div className={`dropdown ${dropdownOpen ? 'open' : ''}`}>
              <div className="user-menu" onClick={() => setDropdownOpen(!dropdownOpen)}>
                <div className="user-avatar">{userInitials}</div>
                <div className="user-info">
                  <span className="user-name">{user?.first_name} {user?.last_name}</span>
                  <span className="user-role">{user?.role}</span>
                </div>
                <ChevronDown size={16} />
              </div>
              
              <div className="dropdown-menu">
                <div className="dropdown-item">
                  <User />
                  <span>Profile</span>
                </div>
                <div className="dropdown-item">
                  <Settings />
                  <span>Preferences</span>
                </div>
                <div className="dropdown-divider" />
                <div className="dropdown-item" onClick={logout}>
                  <LogOut />
                  <span>Logout</span>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
