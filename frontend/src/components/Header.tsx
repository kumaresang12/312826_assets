import { BASE } from "../api-client";

export default function Header() {
  return (
    <header className="header">
      <div className="header-logo">
        <img
          src={`${BASE}/icons/group-2061.svg`}
          alt="REINVENTION.AI"
          width="24"
          height="24"
          className="header-logo-icon"
        />
        <div className="header-logo-divider" />
        <span className="header-logo-brand">REINVENTION.AI</span>
      </div>

      <div className="header-actions">
        <button className="header-action-btn">
          <img
            src={`${BASE}/icons/svg-21.svg`}
            alt="Search"
            width="20"
            height="20"
          />
        </button>
        <button className="header-action-btn">
          <img
            src={`${BASE}/icons/svg-22.svg`}
            alt="Settings"
            width="20"
            height="20"
          />
        </button>
        <button className="header-action-btn">
          <img
            src={`${BASE}/icons/svg-23.svg`}
            alt="Notifications"
            width="20"
            height="20"
          />
          <div className="notification-badge" />
        </button>
      </div>
    </header>
  );
}
