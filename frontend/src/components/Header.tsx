import { BASE } from '../api-client';

export default function Header() {
  return (
    <header className="header">
      <div className="header-logo">
        <img src={`${BASE}/icons/group-2061.svg`} width="24" height="24" alt="Logo" />
        <span>REINVENTION.AI</span>
      </div>
      <div className="header-actions">
        <button className="header-btn">
          <img src={`${BASE}/icons/svg-21.svg`} width="20" height="20" alt="Search" />
        </button>
        <button className="header-btn">
          <img src={`${BASE}/icons/svg-22.svg`} width="20" height="20" alt="Settings" />
        </button>
        <button className="header-btn">
          <img src={`${BASE}/icons/svg-23.svg`} width="20" height="20" alt="Notifications" />
          <span className="notification-badge"></span>
        </button>
      </div>
    </header>
  );
}
