import { Link, useLocation } from 'react-router-dom';
import { LayoutGrid, Users, LayoutDashboard, Settings } from 'lucide-react';

export default function Sidebar() {
  const location = useLocation();
  
  const isActive = (path: string) => {
    if (path === '/') {
      return location.pathname === '/' || location.pathname.startsWith('/projects');
    }
    return location.pathname.startsWith(path);
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">P</div>
        <span className="sidebar-title">Planify</span>
      </div>
      
      <nav className="sidebar-nav">
        <div className="sidebar-section-label">MENU</div>
        
        <Link 
          to="/" 
          className={`sidebar-nav-item ${isActive('/') ? 'active' : ''}`}
        >
          <span className="nav-icon">
            <LayoutGrid size={14} />
          </span>
          Projects
        </Link>
        
        <Link 
          to="/users" 
          className={`sidebar-nav-item ${isActive('/users') ? 'active' : ''}`}
        >
          <span className="nav-icon">
            <Users size={14} />
          </span>
          Users
        </Link>
        
        <div className="sidebar-section-label" style={{ marginTop: '16px' }}>WORKSPACE</div>
        
        <Link 
          to="/dashboard" 
          className={`sidebar-nav-item ${isActive('/dashboard') ? 'active' : ''}`}
        >
          <span className="nav-icon">
            <LayoutDashboard size={14} />
          </span>
          Dashboard
        </Link>
        
        <Link 
          to="/settings" 
          className={`sidebar-nav-item ${isActive('/settings') ? 'active' : ''}`}
        >
          <span className="nav-icon">
            <Settings size={14} />
          </span>
          Settings
        </Link>
      </nav>
      
      <div className="sidebar-user">
        <div 
          className="sidebar-user-avatar" 
          style={{ backgroundColor: '#818CF8' }}
        >
          YO
        </div>
        <div className="sidebar-user-info">
          <div className="sidebar-user-name">You</div>
          <div className="sidebar-user-email">you@acme.com</div>
        </div>
        <span className="sidebar-user-menu">⋮</span>
      </div>
    </aside>
  );
}
