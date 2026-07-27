/**
 * AIRE Worklist Application
 * Main application component with routing and layout.
 */

import { Routes, Route } from "react-router-dom";
import Header from "./components/Header";
import Sidebar from "./components/Sidebar";
import WorklistPage from "./components/WorklistPage";

// Placeholder pages for other routes
function DashboardPage() {
  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Coming soon</p>
      </div>
    </div>
  );
}

function MarketplacePage() {
  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">Marketplace</h1>
        <p className="page-subtitle">Coming soon</p>
      </div>
    </div>
  );
}

function ProjectsPage() {
  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <p className="page-subtitle">Coming soon</p>
      </div>
    </div>
  );
}

function FavoritesPage() {
  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">Favorites</h1>
        <p className="page-subtitle">Coming soon</p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <div className="app-layout">
      <Header />
      <Sidebar />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<WorklistPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/marketplace" element={<MarketplacePage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/favorites" element={<FavoritesPage />} />
        </Routes>
      </main>
    </div>
  );
}
