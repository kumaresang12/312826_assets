import React from 'react';
import { BASE } from '../api-client';

export default function DashboardPage() {
  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Overview of your work and activity</p>
      </div>
      <div className="dashboard-placeholder">
        <div className="placeholder-icon">
          <img src={`${BASE}/icons/svg-24.svg`} alt="" style={{ width: 48, height: 48, opacity: 0.3 }} />
        </div>
        <h2 className="placeholder-title">Dashboard Coming Soon</h2>
        <p className="placeholder-text">Your personalized dashboard with key metrics and insights will appear here.</p>
      </div>
      <footer className="footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
    </div>
  );
}