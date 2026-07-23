import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Plus,
  ListTodo,
  FileText,
  BarChart3,
  Settings,
  LogOut,
  HelpCircle,
  AlertCircle,
  User,
} from 'lucide-react';
import type { User as UserType, DashboardKPIs } from '../types';
import { getCurrentUser, getDashboardKPIs } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const [user, setUser] = useState<UserType | null>(null);
  const [kpis, setKpis] = useState<DashboardKPIs | null>(null);

  useEffect(() => {
    getCurrentUser().then(setUser).catch(console.error);
    getDashboardKPIs().then(setKpis).catch(console.error);
  }, []);

  const isActive = (path: string) => {
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  const isAgentOrAdmin = user?.role === 'agent' || user?.role === 'admin';

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">
              <HelpCircle />
            </div>
            <span className="sidebar-logo-text">Service Tracker</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-title">Main</div>
            <Link to="/" className={`nav-link ${isActive('/') && location.pathname === '/' ? 'active' : ''}`}>
              <LayoutDashboard />
              <span>Dashboard</span>
            </Link>
            <Link to="/requests/new" className={`nav-link ${isActive('/requests/new') ? 'active' : ''}`}>
              <Plus />
              <span>New Request</span>
            </Link>
          </div>

          <div className="nav-section">
            <div className="nav-section-title">Requests</div>
            <Link to="/my-requests" className={`nav-link ${isActive('/my-requests') ? 'active' : ''}`}>
              <FileText />
              <span>My Requests</span>
            </Link>
            {isAgentOrAdmin && (
              <Link to="/requests" className={`nav-link ${isActive('/requests') && !isActive('/requests/new') ? 'active' : ''}`}>
                <ListTodo />
                <span>All Requests</span>
                {kpis && kpis.open_requests > 0 && (
                  <span className="nav-link-badge">{kpis.open_requests}</span>
                )}
              </Link>
            )}
            {isAgentOrAdmin && kpis && kpis.overdue_requests > 0 && (
              <Link to="/requests?sla_status=overdue" className={`nav-link ${location.search.includes('sla_status=overdue') ? 'active' : ''}`}>
                <AlertCircle />
                <span>Overdue</span>
                <span className="nav-link-badge">{kpis.overdue_requests}</span>
              </Link>
            )}
          </div>

          {isAgentOrAdmin && (
            <div className="nav-section">
              <div className="nav-section-title">Analytics</div>
              <Link to="/reports" className={`nav-link ${isActive('/reports') ? 'active' : ''}`}>
                <BarChart3 />
                <span>Reports</span>
              </Link>
            </div>
          )}

          {user?.role === 'admin' && (
            <div className="nav-section">
              <div className="nav-section-title">Administration</div>
              <Link to="/settings" className={`nav-link ${isActive('/settings') ? 'active' : ''}`}>
                <Settings />
                <span>Settings</span>
              </Link>
            </div>
          )}
        </nav>

        <div className="sidebar-footer">
          {user && (
            <div className="user-menu">
              <div className="user-avatar">
                {getInitials(user.first_name, user.last_name)}
              </div>
              <div className="user-info">
                <div className="user-name">{user.first_name} {user.last_name}</div>
                <div className="user-role">{user.role}</div>
              </div>
              <button className="btn btn-ghost btn-sm" title="Logout">
                <LogOut size={18} />
              </button>
            </div>
          )}
          {!user && (
            <div className="user-menu">
              <div className="user-avatar">
                <User size={20} />
              </div>
              <div className="user-info">
                <div className="user-name">Loading...</div>
              </div>
            </div>
          )}
        </div>
      </aside>

      <main className="main-content">
        {children}
      </main>
    </div>
  );
}
