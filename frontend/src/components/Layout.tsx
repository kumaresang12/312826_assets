import { useLocation, useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const navItems = [
    { icon: 'stars-01-1.svg', path: '/create-agent', alt: 'Create Agent' },
    { icon: 'home-05.svg', path: '/dashboard', alt: 'Home' },
    { icon: 'clipboard-check.svg', path: '/worklist', alt: 'Worklist' },
    { icon: 'grid-01.svg', path: '/agents', alt: 'Agents' },
  ];
  return (
    <div className="wizard-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <img src={`${BASE}/icons/group-2061-1.svg`} alt="Logo" style={{ width: 24, height: 24 }} />
        </div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <div
              key={item.path}
              className={`sidebar-nav-item ${location.pathname.startsWith(item.path) ? 'active' : ''}`}
              onClick={() => navigate(item.path)}
            >
              <img src={`${BASE}/icons/${item.icon}`} alt={item.alt} className="icon" />
            </div>
          ))}
        </nav>
        <div className="sidebar-avatar" />
      </aside>
      <main className="main-content">
        <header className="topbar">
          <div className="topbar-brand">
            <img src={`${BASE}/icons/group-2061-1.svg`} alt="Logo" className="topbar-brand-icon" />
            <span className="topbar-brand-text">REINVENTION.AI</span>
          </div>
          <div className="topbar-actions">
            <button className="topbar-btn" onClick={() => navigate('/search')}>
              <img src={`${BASE}/icons/search-lg.svg`} alt="Search" className="icon" />
            </button>
            <button className="topbar-btn" onClick={() => navigate('/settings')}>
              <img src={`${BASE}/icons/moon-01-1.svg`} alt="Theme" className="icon" />
            </button>
            <button className="topbar-btn">
              <img src={`${BASE}/icons/bell-01-1.svg`} alt="Notifications" className="icon" />
              <span className="notification-dot" />
            </button>
          </div>
        </header>
        {children}
      </main>
    </div>
  );
}