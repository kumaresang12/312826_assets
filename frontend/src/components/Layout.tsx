import { useState, useEffect } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { get_notification_count, list_notifications, mark_notification_read, mark_all_notifications_read, update_current_user, get_current_user } from '../api-client';
import type { NotificationResponse, ThemePreference } from '../types';
const HomeIcon = () => <svg className="nav-link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9,22 9,12 15,12 15,22"/></svg>;
const TaskIcon = () => <svg className="nav-link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M9 16l2 2 4-4"/></svg>;
const MarketIcon = () => <svg className="nav-link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6"/></svg>;
const FolderIcon = () => <svg className="nav-link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/></svg>;
const StarIcon = () => <svg className="nav-link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"/></svg>;
const ArchiveIcon = () => <svg className="nav-link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="21,8 21,21 3,21 3,8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/></svg>;
const BellIcon = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></svg>;
const SearchIcon = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>;
const MoonIcon = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>;
const SunIcon = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>;
const ChevronLeftIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15,18 9,12 15,6"/></svg>;
const ChevronRightIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9,18 15,12 9,6"/></svg>;
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [theme, setTheme] = useState<ThemePreference>('dark');
  const [notificationCount, setNotificationCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<NotificationResponse[]>([]);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  useEffect(() => {
    const loadUser = async () => {
      try {
        const user = await get_current_user();
        setTheme(user.theme_preference);
        document.documentElement.setAttribute('data-theme', user.theme_preference === 'auto' ? 'dark' : user.theme_preference);
      } catch { /* ignore */ }
    };
    loadUser();
  }, []);
  useEffect(() => {
    const loadNotificationCount = async () => {
      try {
        const data = await get_notification_count();
        setNotificationCount(data.unread_count);
      } catch { /* ignore */ }
    };
    loadNotificationCount();
  }, []);
  const handleToggleTheme = async () => {
    const newTheme: ThemePreference = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
    try {
      await update_current_user({ theme_preference: newTheme });
    } catch { /* ignore */ }
  };
  const handleOpenNotifications = async () => {
    setShowNotifications(!showNotifications);
    if (!showNotifications) {
      try {
        const data = await list_notifications({ page_size: 10 });
        setNotifications(data.items);
      } catch { /* ignore */ }
    }
  };
  const handleNotificationClick = async (notification: NotificationResponse) => {
    if (!notification.is_read) {
      try {
        await mark_notification_read(notification.id);
        setNotifications(prev => prev.map(n => n.id === notification.id ? { ...n, is_read: true } : n));
        setNotificationCount(prev => Math.max(0, prev - 1));
      } catch { /* ignore */ }
    }
    if (notification.link) {
      navigate(notification.link);
    }
    setShowNotifications(false);
  };
  const handleMarkAllRead = async () => {
    try {
      await mark_all_notifications_read();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setNotificationCount(0);
    } catch { /* ignore */ }
  };
  const navItems = [
    { path: '/', label: 'Dashboard', icon: <HomeIcon /> },
    { path: '/worklist', label: 'Worklist', icon: <TaskIcon /> },
    { path: '/marketplace', label: 'Marketplace', icon: <MarketIcon /> },
    { path: '/projects', label: 'Projects', icon: <FolderIcon /> },
    { path: '/favorites', label: 'Favorites', icon: <StarIcon /> },
  ];
  return (
    <div className="app-layout">
      <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo">R</div>
          <span className="sidebar-title">Reinvention.AI</span>
        </div>
        <nav className="sidebar-nav">
          <div className="nav-section">
            {navItems.map(item => (
              <NavLink key={item.path} to={item.path} className={({ isActive }) => `nav-link ${isActive && location.pathname === item.path ? 'active' : ''}`}>
                {item.icon}
                <span>{item.label}</span>
              </NavLink>
            ))}
          </div>
          <div className="nav-section">
            <div className="nav-section-title">Archives</div>
            <NavLink to="/archives" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <ArchiveIcon />
              <span>Archives</span>
            </NavLink>
          </div>
        </nav>
        <div className="sidebar-footer">
          <button className="collapse-btn" onClick={() => setCollapsed(!collapsed)}>
            {collapsed ? <ChevronRightIcon /> : <ChevronLeftIcon />}
            {!collapsed && <span>Collapse</span>}
          </button>
        </div>
      </aside>
      <div className={`main-wrapper ${collapsed ? 'sidebar-collapsed' : ''}`}>
        <header className="main-header">
          <div className="header-left">
            <h1 className="header-title">
              {location.pathname === '/' ? 'Dashboard' : location.pathname.slice(1).charAt(0).toUpperCase() + location.pathname.slice(2)}
            </h1>
          </div>
          <div className="header-right">
            <div style={{ position: 'relative' }}>
              <button className="header-icon-btn" onClick={() => setShowSearch(!showSearch)}>
                <SearchIcon />
              </button>
              {showSearch && (
                <div className="search-expanded">
                  <input
                    type="text"
                    className="input"
                    placeholder="Search..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    autoFocus
                  />
                </div>
              )}
            </div>
            <div style={{ position: 'relative' }}>
              <button className="header-icon-btn" onClick={handleOpenNotifications}>
                <BellIcon />
                {notificationCount > 0 && <span className="notification-badge" />}
              </button>
              {showNotifications && (
                <div className="notification-dropdown">
                  <div className="notification-header">
                    <span className="notification-header-title">Notifications</span>
                    <button className="btn btn-ghost btn-sm" onClick={handleMarkAllRead}>Mark all read</button>
                  </div>
                  <div className="notification-list">
                    {notifications.length === 0 ? (
                      <div style={{ padding: '20px', textAlign: 'center', color: 'var(--color-text-muted)' }}>No notifications</div>
                    ) : (
                      notifications.map(n => (
                        <div key={n.id} className={`notification-item ${!n.is_read ? 'unread' : ''}`} onClick={() => handleNotificationClick(n)}>
                          <div className={`notification-icon ${n.type}`}>
                            <BellIcon />
                          </div>
                          <div className="notification-content">
                            <div className="notification-title">{n.title}</div>
                            <div className="notification-message">{n.message}</div>
                            <div className="notification-time">{new Date(n.created_at).toLocaleString()}</div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
            <button className="header-icon-btn" onClick={handleToggleTheme}>
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>
            <div className="user-avatar">U</div>
          </div>
        </header>
        <main className="main-content">{children}</main>
      </div>
      {(showNotifications || showSearch) && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50 }} onClick={() => { setShowNotifications(false); setShowSearch(false); }} />
      )}
    </div>
  );
}