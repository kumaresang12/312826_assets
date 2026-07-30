import { BASE } from "../api-client";

export default function Header() {
  return (
    <header className="header">
      <div className="header-logo">
        <img
          src={`${BASE}/icons/group-2061.svg`}
          alt="AIRE Logo"
          className="header-logo-icon"
          width="24"
          height="24"
        />
        <img
          src={`${BASE}/icons/vector-14.svg`}
          alt=""
          width="25"
          height="26"
          style={{ marginLeft: "-12px" }}
        />
        <div style={{ width: "1px", height: "28px", backgroundColor: "#566F71", opacity: 0.7, marginLeft: "8px" }} />
        <span style={{ 
          fontSize: "17px", 
          fontWeight: 400, 
          color: "#1D163D",
          letterSpacing: "0.5px",
          marginLeft: "8px"
        }}>
          REINVENTION.AI
        </span>
      </div>
      <div className="header-actions">
        <button className="header-action-btn" type="button" aria-label="Search">
          <img
            src={`${BASE}/icons/svg-21.svg`}
            alt=""
            width="20"
            height="20"
          />
        </button>
        <button className="header-action-btn" type="button" aria-label="Settings">
          <img
            src={`${BASE}/icons/svg-22.svg`}
            alt=""
            width="20"
            height="20"
          />
        </button>
        <button className="header-action-btn" type="button" aria-label="Notifications">
          <img
            src={`${BASE}/icons/svg-23.svg`}
            alt=""
            width="20"
            height="20"
          />
          <span className="notification-badge" />
        </button>
      </div>
    </header>
  );
}
