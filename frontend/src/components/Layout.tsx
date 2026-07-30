import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import type { UserResponse } from '../types';
import { get_current_user } from '../api-client';
export default function Layout() {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserResponse | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_current_user();
        setUser(data);
      } catch {
        navigate('/login');
      }
    };
    load();
  }, [navigate]);
  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    navigate('/login');
  };
  const isAdmin = user?.role === 'ADMIN';
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-logo">AJU Onboarding</div>
        <ul className="sidebar-nav">
          {isAdmin ? (
            <>
              <li><NavLink to="/dashboard" className={({ isActive }) => isActive ? 'active' : ''}>📊 Dashboard</NavLink></li>
              <li><NavLink to="/applications" className={({ isActive }) => isActive ? 'active' : ''}>📋 Applications</NavLink></li>
              <li><NavLink to="/courses" className={({ isActive }) => isActive ? 'active' : ''}>📚 Courses</NavLink></li>
              <li><NavLink to="/users" className={({ isActive }) => isActive ? 'active' : ''}>👥 Users</NavLink></li>
              <li><NavLink to="/audit-logs" className={({ isActive }) => isActive ? 'active' : ''}>📝 Audit Logs</NavLink></li>
            </>
          ) : (
            <>
              <li><NavLink to="/dashboard" className={({ isActive }) => isActive ? 'active' : ''}>🏠 Dashboard</NavLink></li>
              <li><NavLink to="/courses" className={({ isActive }) => isActive ? 'active' : ''}>📚 Courses</NavLink></li>
              <li><NavLink to="/applications" className={({ isActive }) => isActive ? 'active' : ''}>📋 My Application</NavLink></li>
              <li><NavLink to="/documents" className={({ isActive }) => isActive ? 'active' : ''}>📄 Documents</NavLink></li>
              <li><NavLink to="/me" className={({ isActive }) => isActive ? 'active' : ''}>👤 Profile</NavLink></li>
            </>
          )}
        </ul>
      </aside>
      <div className="main-content">
        <header className="topbar">
          <div className="topbar-title">{isAdmin ? 'Admin Portal' : 'Student Portal'}</div>
          <div className="topbar-user">
            {user && <span>{user.name}</span>}
            <button className="btn btn-secondary btn-sm" onClick={handleLogout}>Logout</button>
          </div>
        </header>
        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}