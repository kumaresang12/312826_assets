import { Routes, Route, Link, useLocation } from "react-router-dom";
import Dashboard from "./components/Dashboard";
import TaskList from "./components/TaskList";
import { BASE } from "./api-client";

export default function App() {
  const location = useLocation();
  const isDashboard = location.pathname === "/" || location.pathname === "";

  return (
    <div className="app">
      {/* Navigation */}
      <nav className="navigation">
        {isDashboard ? (
          <span className="navigation__logo">Dashboard app</span>
        ) : (
          <Link
            to="/"
            className="navigation__logo"
            style={{ textDecoration: "none" }}
          >
            Task app
          </Link>
        )}
        <div className="navigation__actions">
          {isDashboard ? (
            <>
              <Link to="/tasks" style={{ textDecoration: "none" }}>
                <button className="navigation__button navigation__button--secondary">
                  <img
                    src={`${BASE}/icons/more-horizontal.svg`}
                    alt="More"
                    width="24"
                    height="24"
                  />
                </button>
              </Link>
              <button className="navigation__button navigation__button--primary">
                Share
              </button>
            </>
          ) : (
            <Link to="/" style={{ textDecoration: "none" }}>
              <button className="navigation__button navigation__button--primary">
                Dashboard
              </button>
            </Link>
          )}
          <div className="navigation__avatar">
            <div className="navigation__avatar-img" />
            <svg
              className="navigation__avatar-chevron"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
            >
              <path
                d="M6 9L12 15L18 9"
                stroke="#828282"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/tasks" element={<TaskList />} />
      </Routes>
    </div>
  );
}
