import { Link, useLocation } from 'react-router-dom';
import { BASE } from '../api-client';

export default function Header() {
  const location = useLocation();
  const isLanding = location.pathname === '/';

  return (
    <header className="header" style={isLanding ? { background: 'transparent', boxShadow: 'none' } : undefined}>
      <Link to="/" className="header-logo">
        <img
          src={`${BASE}/icons/group-2061-3.svg`}
          alt="Logo"
          className="header-logo-icon"
          width={24}
          height={24}
        />
        <span className="header-logo-text">
          <span>RE</span>INVENTION.AI
        </span>
      </Link>
      <div className="header-actions">
        <button className="header-icon-btn">
          <img src={`${BASE}/icons/search-lg.svg`} alt="Search" width={20} height={20} />
        </button>
        <button className="header-icon-btn">
          <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" width={20} height={20} />
        </button>
        <button className="header-icon-btn">
          <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" width={20} height={20} />
          <span className="notification-badge" />
        </button>
      </div>
    </header>
  );
}
