import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
export function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const isActive = (path: string) => location.pathname === path;
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <svg className="logo-icon" viewBox="0 0 25 26" fill="none">
            <path d="M12.5 0L25 7.5V18.5L12.5 26L0 18.5V7.5L12.5 0Z" fill="#A100FF"/>
          </svg>
          <div className="logo-divider" />
          <div className="logo-text">
            <svg width="24" height="24" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="11" stroke="url(#grad1)" strokeWidth="2" fill="none"/>
              <circle cx="12" cy="12" r="4" stroke="url(#grad1)" strokeWidth="2" fill="none"/>
              <defs><linearGradient id="grad1" x1="0" y1="0" x2="24" y2="24"><stop stopColor="#46AFB8"/><stop offset="1" stopColor="#D9A439"/></linearGradient></defs>
            </svg>
            <span style={{fontWeight:500,fontSize:'0.875rem',color:'var(--color-accent)'}}>REINVENTION.AI</span>
          </div>
        </div>
        <div className="header-actions">
          <button className="header-btn" aria-label="Search"><svg viewBox="0 0 20 20"><circle cx="9" cy="9" r="6"/><path d="M14 14L18 18"/></svg></button>
          <button className="header-btn" aria-label="Theme"><svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="7"/></svg></button>
          <button className="header-btn" aria-label="Notifications">
            <svg viewBox="0 0 20 20"><path d="M4 8a6 6 0 1112 0v4l2 2H2l2-2V8z"/><path d="M9 18h2"/></svg>
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-section">
            <NavLink to="#" className="nav-item"><div className="nav-icon"><svg viewBox="0 0 22 22"><circle cx="17" cy="17" r="3"/><path d="M3 3h16v10H3z"/></svg></div><span>New Chat</span></NavLink>
          </div>
          <nav className="sidebar-nav">
            <NavLink to="/" className={`nav-item ${isActive('/') ? 'active' : ''}`}><div className={`nav-icon ${isActive('/') ? 'active' : ''}`}><svg viewBox="0 0 22 22"><path d="M3 9l8-6 8 6v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/><path d="M9 22V12h4v10"/></svg></div><span>Dashboard</span></NavLink>
            <NavLink to="/worklist" className={`nav-item ${isActive('/worklist') ? 'active' : ''}`}><div className={`nav-icon ${isActive('/worklist') ? 'active' : ''}`}><svg viewBox="0 0 22 22"><rect x="3" y="3" width="16" height="16" rx="2"/><path d="M7 8h8M7 12h8M7 16h4"/></svg></div><span>Worklist</span></NavLink>
            <NavLink to="/marketplace" className={`nav-item ${isActive('/marketplace') ? 'active' : ''}`}><div className={`nav-icon ${isActive('/marketplace') ? 'active' : ''}`}><svg viewBox="0 0 22 22"><rect x="3" y="3" width="6" height="6" rx="1"/><rect x="13" y="3" width="6" height="6" rx="1"/><rect x="3" y="13" width="6" height="6" rx="1"/><rect x="13" y="13" width="6" height="6" rx="1"/></svg></div><span>Marketplace</span></NavLink>
            <NavLink to="/projects" className={`nav-item ${isActive('/projects') ? 'active' : ''}`}><div className={`nav-icon ${isActive('/projects') ? 'active' : ''}`}><svg viewBox="0 0 22 22"><path d="M2 6h18v12a2 2 0 01-2 2H4a2 2 0 01-2-2V6z"/><path d="M8 2h6l2 4H6l2-4z"/></svg></div><span>Projects</span></NavLink>
            <NavLink to="/favorites" className={`nav-item ${isActive('/favorites') ? 'active' : ''}`}><div className={`nav-icon ${isActive('/favorites') ? 'active' : ''}`}><svg viewBox="0 0 22 22"><path d="M11 2l2.5 6H20l-5 4 2 6-6-4-6 4 2-6-5-4h6.5L11 2z"/></svg></div><span>Favorites</span></NavLink>
          </nav>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="sidebar-section-header"><span>Projects</span><svg width="14" height="14" viewBox="0 0 14 14"><path d="M4 5l3 3 3-3" stroke="var(--color-secondary)" fill="none"/></svg></div>
            <NavLink to="/projects" className="nav-item" style={{fontSize:'0.875rem',color:'var(--color-primary)'}}><svg width="18" height="18" viewBox="0 0 18 18" style={{stroke:'var(--color-primary)',fill:'none'}}><rect x="2" y="4" width="14" height="12" rx="2"/><path d="M9 8v4M7 10h4"/></svg><span>Create Project</span></NavLink>
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="sidebar-section-header"><span>Recent Chats</span><svg width="14" height="14" viewBox="0 0 14 14"><path d="M4 5l3 3 3-3" stroke="var(--color-secondary)" fill="none"/></svg></div>
            <NavLink to="#" className="nav-item" style={{fontSize:'0.875rem',color:'var(--color-primary)'}}><svg width="18" height="18" viewBox="0 0 18 18" style={{stroke:'var(--color-primary)',fill:'none'}}><rect x="2" y="4" width="14" height="12" rx="2"/><path d="M9 8v4M7 10h4"/></svg><span>Start new chat</span></NavLink>
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="sidebar-section-header"><span>Archives</span><svg width="14" height="14" viewBox="0 0 14 14"><path d="M5 4l3 3 3-3" stroke="var(--color-secondary)" fill="none" transform="rotate(-90 7 7)"/></svg></div>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="user-avatar"><div className="user-avatar-img" style={{background:'linear-gradient(135deg,#f0f0f0,#e0e0e0)'}} /><span className="user-status" /></div>
          <div className="user-info"><div className="user-name">Matthew Hogger</div><div className="user-role">Solution Architect</div></div>
        </div>
      </aside>
      <main className="main-content">{children}<footer className="footer"><span className="footer-text">© 2026 Accenture. All rights reserved.</span></footer></main>
      <button className="fab" aria-label="AI Chat"><svg viewBox="0 0 28 28" fill="none"><circle cx="14" cy="14" r="12" stroke="white" strokeWidth="2"/><path d="M10 14h8M14 10v8" stroke="white" strokeWidth="2"/></svg></button>
    </div>
  );
}