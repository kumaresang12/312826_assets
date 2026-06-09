import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import WorklistPage from './pages/1558wdefault(id-0:470)Page';
function MarketplacePage() {
  return <div className="placeholder-page"><h1>Marketplace</h1><p>Coming soon...</p></div>;
}
function MarketplaceDetailPage() {
  return <div className="placeholder-page"><h1>Marketplace Item</h1><p>Coming soon...</p></div>;
}
function ProjectsPage() {
  return <div className="placeholder-page"><h1>Projects</h1><p>Coming soon...</p></div>;
}
function ProjectDetailPage() {
  return <div className="placeholder-page"><h1>Project Details</h1><p>Coming soon...</p></div>;
}
function FavoritesPage() {
  return <div className="placeholder-page"><h1>Favorites</h1><p>Coming soon...</p></div>;
}
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/marketplace" element={<Layout><MarketplacePage /></Layout>} />
        <Route path="/marketplace/:id" element={<Layout><MarketplaceDetailPage /></Layout>} />
        <Route path="/projects" element={<Layout><ProjectsPage /></Layout>} />
        <Route path="/projects/:id" element={<Layout><ProjectDetailPage /></Layout>} />
        <Route path="/favorites" element={<Layout><FavoritesPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}