import { useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Menu } from "lucide-react";
import { Sidebar } from "./components/Sidebar";
import { WorklistPage } from "./components/WorklistPage";
import "./App.css";

function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="page-header">
      <h1 className="page-title">{title}</h1>
      <p className="page-subtitle">This page is coming soon</p>
    </div>
  );
}

function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="app-layout">
      <button
        className="mobile-menu-btn"
        onClick={() => setSidebarOpen(true)}
        aria-label="Open menu"
      >
        <Menu className="icon" size={24} />
      </button>

      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <main className="main-content">
        <div className="page-container">
          <Routes>
            <Route path="/" element={<WorklistPage />} />
            <Route path="/dashboard" element={<PlaceholderPage title="Dashboard" />} />
            <Route path="/marketplace" element={<PlaceholderPage title="Marketplace" />} />
            <Route path="/projects" element={<PlaceholderPage title="Projects" />} />
            <Route path="/projects/:id" element={<PlaceholderPage title="Project Details" />} />
            <Route path="/favorites" element={<PlaceholderPage title="Favorites" />} />
            <Route path="/archives" element={<PlaceholderPage title="Archives" />} />
          </Routes>
        </div>

        <footer className="app-footer">
          © 2026 Accenture. All rights reserved.
        </footer>
      </main>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, "")}>
      <AppLayout />
    </BrowserRouter>
  );
}

export default App;
