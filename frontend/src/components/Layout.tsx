import { NavLink, Outlet } from 'react-router-dom';
export default function Layout() {
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-logo">Migration Tracker</div>
        <nav className="sidebar-nav">
          <NavLink to="/dashboard" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            📊 Dashboard
          </NavLink>
          <NavLink to="/modules" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            📦 Modules
          </NavLink>
          <NavLink to="/tasks" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            ✅ Tasks
          </NavLink>
          <NavLink to="/audits" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            🔍 Audits
          </NavLink>
        </nav>
      </aside>
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}