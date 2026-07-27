/**
 * Header component with REINVENTION.AI branding.
 */

import { BASE } from "../api-client";

export default function Header() {
  return (
    <header className="header">
      <div className="header-logo">
        <img
          src={`${BASE}/icons/group-2061.svg`}
          alt="AIRE Logo"
          width="24"
          height="24"
        />
        <div className="header-logo-text">
          <img
            src={`${BASE}/icons/vector-14.svg`}
            alt="Accenture"
            width="25"
            height="26"
          />
          <div className="header-divider" />
          <span
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "17px",
              fontWeight: 500,
              color: "#1D163D",
              letterSpacing: "-0.3px",
            }}
          >
            REINVENTION.AI
          </span>
        </div>
      </div>
      <div className="header-actions">
        <button className="header-action-btn" aria-label="Search">
          <img
            src={`${BASE}/icons/svg-31.svg`}
            alt="Search"
            width="20"
            height="20"
          />
        </button>
        <button className="header-action-btn" aria-label="Settings">
          <img
            src={`${BASE}/icons/svg-32.svg`}
            alt="Settings"
            width="20"
            height="20"
          />
        </button>
        <button className="header-action-btn" aria-label="Notifications">
          <img
            src={`${BASE}/icons/svg-33.svg`}
            alt="Notifications"
            width="20"
            height="20"
          />
          <span className="header-action-badge" />
        </button>
      </div>
    </header>
  );
}
