import { NavLink, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { getTickets } from '../api-client';

function Sidebar() {
  const location = useLocation();
  const [ticketCount, setTicketCount] = useState(0);

  useEffect(() => {
    getTickets().then(data => {
      setTicketCount(data.total);
    }).catch(() => {
      // Ignore errors
    });
  }, []);

  const navItems = [
    { path: '/requests', label: 'Requests', icon: '🎫', badge: ticketCount > 0 ? ticketCount : null },
    { path: '/employees', label: 'Employees', icon: '👤' },
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/reports', label: 'Reports', icon: '📈' },
  ];

  const isActive = (path: string) => {
    if (path === '/requests') {
      return location.pathname === '/requests' || location.pathname.startsWith('/requests/');
    }
    return location.pathname === path;
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">SR</div>
        <span className="sidebar-logo-text">ServiceDesk</span>
      </div>

      <div className="sidebar-section-label">MAIN</div>

      <nav className="sidebar-nav">
        {navItems.map(item => (
          <NavLink
            key={item.path}
            to={item.path}
            className={`sidebar-nav-item ${isActive(item.path) ? 'active' : ''}`}
          >
            <span className="nav-icon">{item.icon}</span>
            <span>{item.label}</span>
            {item.badge && <span className="nav-badge">{item.badge}</span>}
          </NavLink>
        ))}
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

export default Sidebar;
