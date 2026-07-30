import { BASE } from "../api-client";

export default function Header() {
  return (
    <header className="app-header">
      {/* Logo */}
      <div className="header-logo">
        <img
          src={`${BASE}/icons/group-2061.svg`}
          alt="REINVENTION.AI"
          className="header-logo-icon"
          width="24"
          height="24"
        />
        <div className="header-logo-text">
          <img
            src={`${BASE}/icons/vector-13.svg`}
            alt=""
            width="12"
            height="16"
          />
          <img
            src={`${BASE}/icons/vector-12.svg`}
            alt=""
            width="10"
            height="16"
          />
          <img
            src={`${BASE}/icons/vector.svg`}
            alt=""
            width="1"
            height="16"
          />
          <img
            src={`${BASE}/icons/vector-10.svg`}
            alt=""
            width="13"
            height="16"
          />
          <img
            src={`${BASE}/icons/vector-9.svg`}
            alt=""
            width="13"
            height="16"
          />
          <img
            src={`${BASE}/icons/vector-8.svg`}
            alt=""
            width="10"
            height="16"
          />
          <img
            src={`${BASE}/icons/vector-7.svg`}
            alt=""
            width="13"
            height="16"
          />
          <img
            src={`${BASE}/icons/vector-6.svg`}
            alt=""
            width="12"
            height="16"
          />
          <img
            src={`${BASE}/icons/vector.svg`}
            alt=""
            width="1"
            height="16"
          />
          <img
            src={`${BASE}/icons/vector-4.svg`}
            alt=""
            width="14"
            height="17"
          />
          <img
            src={`${BASE}/icons/vector-3.svg`}
            alt=""
            width="13"
            height="16"
          />
          <img
            src={`${BASE}/icons/vector-2.svg`}
            alt=""
            width="2"
            height="2"
          />
          <img
            src={`${BASE}/icons/vector-1.svg`}
            alt=""
            width="13"
            height="16"
          />
          <img
            src={`${BASE}/icons/vector.svg`}
            alt=""
            width="1"
            height="16"
          />
        </div>
        <div className="header-divider" />
        <img
          src={`${BASE}/icons/vector-14.svg`}
          alt="Accenture"
          className="header-brand-icon"
          width="25"
          height="26"
        />
      </div>

      {/* Header Actions */}
      <div className="header-actions">
        <button className="header-action-btn">
          <img
            src={`${BASE}/icons/svg-31.svg`}
            alt="Search"
            width="20"
            height="20"
          />
        </button>
        <button className="header-action-btn">
          <img
            src={`${BASE}/icons/svg-32.svg`}
            alt="Settings"
            width="20"
            height="20"
          />
        </button>
        <button className="header-action-btn">
          <img
            src={`${BASE}/icons/svg-33.svg`}
            alt="Notifications"
            width="20"
            height="20"
          />
          <span className="notification-badge" />
        </button>
      </div>
    </header>
  );
}
