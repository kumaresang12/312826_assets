import { NavLink, Outlet, useLocation } from 'react-router-dom';
export default function Layout() {
  const location = useLocation();
  const isCalcActive = location.pathname.startsWith('/calculator');
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-logo">⏱️ Time Calculator</div>
        <nav className="sidebar-nav">
          <div className="sidebar-section">Calculator</div>
          <NavLink to="/calculator/age" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 4-6 8-6s8 2 8 6"/></svg>
            Age Calculator
          </NavLink>
          <NavLink to="/calculator/anniversary" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
            Anniversary
          </NavLink>
          <NavLink to="/calculator/elapsed" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
            Elapsed Time
          </NavLink>
          <div className="sidebar-section">Data</div>
          <NavLink to="/history" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 12a9 9 0 1 0 9-9 9 9 0 0 0-6.36 2.64"/><path d="M3 3v6h6"/><path d="M12 7v5l3 3"/></svg>
            History
          </NavLink>
          <NavLink to="/saved-dates" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
            Saved Dates
          </NavLink>
        </nav>
      </aside>
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}