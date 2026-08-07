import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { get_current_user } from '../api-client';
import type { UserResponse } from '../types';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserResponse | null>(null);
  useEffect(() => {
    const loadUser = async () => {
      try {
        const u = await get_current_user();
        setUser(u);
      } catch {
        navigate('/login');
      }
    };
    loadUser();
  }, [navigate]);
  const handleLogout = () => { localStorage.removeItem('token'); navigate('/login'); };
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">ExpenseFlow</div>
        <nav className="sidebar-nav">
          <div className="sidebar-section">Employee</div>
          <NavLink to="/expenses" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            📋 My Expenses
          </NavLink>
          {(user?.role === 'Manager' || user?.role === 'Admin') && (
            <>
              <div className="sidebar-section">Manager</div>
              <NavLink to="/approvals" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                ✅ Pending Approvals
              </NavLink>
              <NavLink to="/approvals/history" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                📜 Approval History
              </NavLink>
            </>
          )}
          {user?.role === 'Admin' && (
            <>
              <div className="sidebar-section">Admin</div>
              <NavLink to="/categories" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                🏷️ Categories
              </NavLink>
              <NavLink to="/users" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                👥 Users
              </NavLink>
              <NavLink to="/mark-paid" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                💰 Mark Paid
              </NavLink>
            </>
          )}
          <div className="sidebar-section">Account</div>
          <NavLink to="/me" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            👤 My Profile
          </NavLink>
          <button onClick={handleLogout} className="sidebar-link" style={{ border: 'none', width: '100%', textAlign: 'left', cursor: 'pointer', background: 'none' }}>
            🚪 Logout
          </button>
        </nav>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}