import { Routes, Route } from 'react-router-dom';
import { MessageSquarePlus } from 'lucide-react';
import Sidebar from './components/Sidebar';
import WorklistPage from './components/WorklistPage';

function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="page-header">
      <h1 className="page-title">{title}</h1>
      <p className="page-subtitle">This page is under construction</p>
    </div>
  );
}

export default function App() {
  return (
    <div className="app-layout">
      <Sidebar />

      <main className="app-main">
        <header className="app-header">
          <button className="header-btn">
            <MessageSquarePlus size={18} />
            <span>New Chat</span>
          </button>
        </header>

        <div className="app-content">
          <Routes>
            <Route path="/" element={<WorklistPage />} />
            <Route path="/worklist" element={<WorklistPage />} />
            <Route path="/dashboard" element={<PlaceholderPage title="Dashboard" />} />
            <Route path="/marketplace" element={<PlaceholderPage title="Marketplace" />} />
            <Route path="/projects" element={<PlaceholderPage title="Projects" />} />
            <Route path="/favorites" element={<PlaceholderPage title="Favorites" />} />
          </Routes>
        </div>

        <footer className="app-footer">© 2026 Accenture. All rights reserved.</footer>
      </main>
    </div>
  );
}
