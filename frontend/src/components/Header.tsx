/**
 * Header component with REINVENTION.AI branding
 */

import { BASE } from "../api-client";

export default function Header() {
  return (
    <header className="header">
      <div className="header-logo">
        <div className="header-brand">
          <img
            src={`${BASE}/icons/vector-14.svg`}
            alt=""
            width={25}
            height={26}
            className="header-logo-icon"
            style={{ filter: "none" }}
          />
          <div className="header-brand-divider" />
          <img
            src={`${BASE}/icons/group-2061.svg`}
            alt="Logo"
            width={24}
            height={24}
          />
          <div className="header-brand-text">
            <span style={{ 
              fontFamily: 'Inter', 
              fontSize: '17px', 
              fontWeight: 400, 
              color: '#1D163D',
              letterSpacing: '0.5px'
            }}>
              REINVENTION.AI
            </span>
          </div>
        </div>
      </div>
      
      <div className="header-actions">
        <button className="header-action-btn" aria-label="Search">
          <img
            src={`${BASE}/icons/svg-21.svg`}
            alt=""
            width={20}
            height={20}
          />
        </button>
        <button className="header-action-btn" aria-label="Settings">
          <img
            src={`${BASE}/icons/svg-22.svg`}
            alt=""
            width={20}
            height={20}
          />
        </button>
        <button className="header-action-btn" aria-label="Notifications">
          <img
            src={`${BASE}/icons/svg-23.svg`}
            alt=""
            width={20}
            height={20}
          />
          <span className="notification-badge" />
        </button>
      </div>
    </header>
  );
}
