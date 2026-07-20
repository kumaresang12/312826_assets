import { Outlet, Link, useLocation } from "react-router-dom";
import { BASE } from "../api-client";

function Layout() {
  const location = useLocation();
  const isWorklist = location.pathname.includes("/worklist");

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <Link to="/" className="header-logo">
          <img 
            src={`${BASE}/icons/group-2061.svg`} 
            alt="Logo" 
            className="header-logo-icon"
            width="24"
            height="24"
          />
          <span className="header-logo-text">
            <span>RE</span>INVENTION.AI
          </span>
        </Link>
        <div className="header-actions">
          <div className="header-action-btn">
            <img 
              src={`${BASE}/icons/svg-21.svg`} 
              alt="Search" 
              width="20" 
              height="20"
            />
          </div>
          <div className="header-action-btn">
            <img 
              src={`${BASE}/icons/svg-22.svg`} 
              alt="Settings" 
              width="20" 
              height="20"
            />
          </div>
          <div className="header-action-btn">
            <img 
              src={`${BASE}/icons/svg-23.svg`} 
              alt="Notifications" 
              width="20" 
              height="20"
            />
            <div className="header-action-badge" />
          </div>
        </div>
      </header>

      {/* Sidebar */}
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <Link to="/" className="sidebar-new-chat">
              <div className="sidebar-new-chat-icon">
                <img 
                  src={`${BASE}/icons/stars-01.svg`} 
                  alt="AI" 
                  width="34" 
                  height="34"
                />
              </div>
              <span className="sidebar-new-chat-text">New Chat</span>
            </Link>
          </div>

          <nav className="sidebar-nav">
            <Link to="/" className="sidebar-nav-item">
              <div className="sidebar-nav-icon">
                <img 
                  src={`${BASE}/icons/svg-24.svg`} 
                  alt="Dashboard" 
                  width="22" 
                  height="22"
                />
              </div>
              <span>Dashboard</span>
            </Link>
            <Link 
              to="/worklist" 
              className={`sidebar-nav-item ${isWorklist ? "active" : ""}`}
            >
              <div className="sidebar-nav-icon">
                <img 
                  src={`${BASE}/icons/svg-25.svg`} 
                  alt="Worklist" 
                  width="22" 
                  height="22"
                />
              </div>
              <span>Worklist</span>
            </Link>
            <Link to="/" className="sidebar-nav-item">
              <div className="sidebar-nav-icon">
                <img 
                  src={`${BASE}/icons/svg-26.svg`} 
                  alt="Marketplace" 
                  width="22" 
                  height="22"
                />
              </div>
              <span>Marketplace</span>
            </Link>
            <Link to="/" className="sidebar-nav-item">
              <div className="sidebar-nav-icon">
                <img 
                  src={`${BASE}/icons/svg-27.svg`} 
                  alt="Projects" 
                  width="22" 
                  height="22"
                />
              </div>
              <span>Projects</span>
            </Link>
            <Link to="/" className="sidebar-nav-item">
              <div className="sidebar-nav-icon">
                <img 
                  src={`${BASE}/icons/svg-28.svg`} 
                  alt="Favorites" 
                  width="22" 
                  height="22"
                />
              </div>
              <span>Favorites</span>
            </Link>
          </nav>

          <div className="sidebar-sections">
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <div className="sidebar-section-header">
                <span>Projects</span>
                <img 
                  src={`${BASE}/icons/svg-29.svg`} 
                  alt="Expand" 
                  width="14" 
                  height="14"
                />
              </div>
              <div className="sidebar-section-items">
                <Link to="/" className="sidebar-section-item">
                  <img 
                    src={`${BASE}/icons/svg-30.svg`} 
                    alt="Create" 
                    width="18" 
                    height="18"
                  />
                  <span>Create Project</span>
                </Link>
                <Link to="/" className="sidebar-section-item">
                  <img 
                    src={`${BASE}/icons/svg-31.svg`} 
                    alt="Project" 
                    width="18" 
                    height="18"
                  />
                  <span>Technology Rein…</span>
                </Link>
                <Link to="/" className="sidebar-section-item">
                  <img 
                    src={`${BASE}/icons/svg-34.svg`} 
                    alt="Project" 
                    width="18" 
                    height="18"
                  />
                  <span>Technology Reinve…</span>
                </Link>
              </div>
            </div>
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <div className="sidebar-section-header">
                <span>Recent Chats</span>
                <img 
                  src={`${BASE}/icons/svg-29.svg`} 
                  alt="Expand" 
                  width="14" 
                  height="14"
                />
              </div>
              <div className="sidebar-section-items">
                <Link to="/" className="sidebar-section-item">
                  <img 
                    src={`${BASE}/icons/svg-39.svg`} 
                    alt="Chat" 
                    width="18" 
                    height="18"
                  />
                  <span>Start new chat</span>
                </Link>
                <Link to="/" className="sidebar-section-item">
                  <img 
                    src={`${BASE}/icons/svg-40.svg`} 
                    alt="Chat" 
                    width="18" 
                    height="18"
                  />
                  <span>Technology Reinve…</span>
                </Link>
              </div>
            </div>
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <div className="sidebar-section-header">
                <span>Archives</span>
                <img 
                  src={`${BASE}/icons/svg-46.svg`} 
                  alt="Expand" 
                  width="14" 
                  height="14"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="sidebar-user">
          <div className="sidebar-user-info">
            <div className="sidebar-avatar">
              <div className="sidebar-avatar-status" />
            </div>
            <div className="sidebar-user-details">
              <div className="sidebar-user-name">Matthew Hogger</div>
              <div className="sidebar-user-role">Solution Architect</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <Outlet />
        <footer className="footer">
          <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>

      {/* AI Chat Button */}
      <div className="ai-chat-btn">
        <img 
          src={`${BASE}/icons/stars-01.svg`} 
          alt="AI Chat" 
          width="28" 
          height="28"
        />
      </div>
    </div>
  );
}

export default Layout;
