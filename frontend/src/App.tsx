import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import WorklistPage from './pages/WorklistPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function DashboardPage() {
  return <div className="placeholder-page">Dashboard Page (Coming Soon)</div>;
}
function MarketplacePage() {
  return <div className="placeholder-page">Marketplace Page (Coming Soon)</div>;
}
function MarketplaceDetailPage() {
  return <div className="placeholder-page">Marketplace Detail Page (Coming Soon)</div>;
}
function ProjectsPage() {
  return <div className="placeholder-page">Projects Page (Coming Soon)</div>;
}
function FavoritesPage() {
  return <div className="placeholder-page">Favorites Page (Coming Soon)</div>;
}
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/worklist" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/marketplace" element={<Layout><MarketplacePage /></Layout>} />
        <Route path="/marketplace/:id" element={<Layout><MarketplaceDetailPage /></Layout>} />
        <Route path="/projects" element={<Layout><ProjectsPage /></Layout>} />
        <Route path="/favorites" element={<Layout><FavoritesPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;