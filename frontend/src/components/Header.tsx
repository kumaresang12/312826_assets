import { BASE } from "../api-client";

export default function Header() {
  return (
    <header className="header">
      <div className="header-logo">
        <img
          src={`${BASE}/icons/vector-14.svg`}
          alt=""
          width="25"
          height="26"
          className="icon"
        />
        <img
          src={`${BASE}/icons/vector-251.svg`}
          alt=""
          width="1"
          height="28"
          style={{ opacity: 0.7 }}
          className="icon"
        />
        <img
          src={`${BASE}/icons/group-2061.svg`}
          alt=""
          width="24"
          height="24"
          className="icon"
        />
        <span
          style={{
            fontFamily: "Inter, sans-serif",
            fontSize: 17,
            fontWeight: 500,
            color: "#1D163D",
            letterSpacing: "0.5px",
          }}
        >
          REINVENTION.AI
        </span>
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
          <span className="header-notification-badge" />
        </button>
      </div>
    </header>
  );
}
