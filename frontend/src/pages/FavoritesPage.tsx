import React from 'react';
import { BASE } from '../api-client';

export default function FavoritesPage() {
  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">Favorites</h1>
        <p className="page-subtitle">Your favorite projects and items</p>
      </div>
      <div className="dashboard-placeholder">
        <div className="placeholder-icon">
          <img src={`${BASE}/icons/svg-28.svg`} alt="" style={{ width: 48, height: 48, opacity: 0.3 }} />
        </div>
        <h2 className="placeholder-title">Favorites Coming Soon</h2>
        <p className="placeholder-text">Your favorite projects will appear here for quick access.</p>
      </div>
      <footer className="footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
    </div>
  );
}