import { ReactNode, useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getTickets } from '../api-client';

interface LayoutProps {
  children: ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const [ticketCount, setTicketCount] = useState(0);

  useEffect(() => {
    getTickets()
      .then(tickets => {
        const openCount = tickets.filter(t => 
          t.status === 'Open' || t.status === 'In Progress'
        ).length;
        setTicketCount(openCount);
      })
      .catch(console.error);
  }, []);

  const isActive = (path: string) => {
    if (path === '/requests') {
      return location.pathname === '/requests' || 
             location.pathname.startsWith('/requests/');
    }
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">SR</div>
          <span className="sidebar-title">ServiceDesk</span>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section-title">MAIN</div>
          
          <Link 
            to="/requests" 
            className={`sidebar-nav-item ${isActive('/requests') ? 'active' : ''}`}
          >
            <span className="icon">🎫</span>
            <span>Requests</span>
            {ticketCount > 0 && <span className="badge">{ticketCount}</span>}
          </Link>

          <Link 
            to="/employees" 
            className={`sidebar-nav-item ${isActive('/employees') ? 'active' : ''}`}
          >
            <span className="icon">👤</span>
            <span>Employees</span>
          </Link>

          <Link 
            to="/dashboard" 
            className={`sidebar-nav-item ${isActive('/dashboard') ? 'active' : ''}`}
          >
            <span className="icon">📊</span>
            <span>Dashboard</span>
          </Link>

          <Link 
            to="/reports" 
            className={`sidebar-nav-item ${isActive('/reports') ? 'active' : ''}`}
          >
            <span className="icon">📈</span>
            <span>Reports</span>
          </Link>
        </nav>

        <div className="sidebar-footer">
          <div className="user-avatar">AD</div>
          <div className="user-info">
            <div className="user-name">Admin</div>
            <div className="user-email">admin@desk.com</div>
          </div>
        </div>
      </aside>

      <main className="main-content">
        {children}
      </main>
    </div>
  );
}

export default Layout;
