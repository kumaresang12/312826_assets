import { Outlet } from 'react-router-dom';
import Header from './Header';
import Sidebar from './Sidebar';
import { BASE } from '../api-client';

export default function Layout() {
  return (
    <div className="app-layout">
      <Header />
      <Sidebar />
      <main className="main-content">
        <Outlet />
        <footer className="footer">
          <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>
      <button className="ai-chat-btn">
        <img src={`${BASE}/icons/stars-01.svg`} width="28" height="28" alt="AI Chat" />
      </button>
    </div>
  );
}
