/**
 * App Component
 * Main application with routing and layout
 */

import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { Sidebar } from './components/Sidebar';
import { MyWorklist } from './pages/MyWorklist';
import './App.css';

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <div className="app-layout">
        {/* Sidebar */}
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        {/* Main Content */}
        <main className="main-content">
          {/* Mobile Header */}
          <div className="mobile-header" style={{ display: 'none' }}>
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={24} />
            </button>
          </div>

          {/* Routes */}
          <Routes>
            <Route path="/" element={<MyWorklist />} />
            <Route path="/worklist" element={<MyWorklist />} />
            <Route path="/dashboard" element={<PlaceholderPage title="Dashboard" />} />
            <Route path="/marketplace" element={<PlaceholderPage title="Marketplace" />} />
            <Route path="/projects" element={<PlaceholderPage title="Projects" />} />
            <Route path="/projects/new" element={<PlaceholderPage title="Create Project" />} />
            <Route path="/favorites" element={<PlaceholderPage title="Favorites" />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

// Placeholder component for unimplemented pages
function PlaceholderPage({ title }: { title: string }) {
  return (
    <div>
      <header className="page-header">
        <h1 className="page-title">{title}</h1>
        <p className="page-subtitle">This page is coming soon</p>
      </header>
      <div className="worklist-table-container">
        <div className="empty-state">
          <h3 className="empty-state-title">{title}</h3>
          <p className="empty-state-text">
            This feature is under development. Check back later!
          </p>
        </div>
      </div>
    </div>
  );
}

export default App;
