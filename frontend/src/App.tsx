import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import WorklistPage from './pages/1558wdefault(id-0:470)Page';
import DashboardPage from './pages/DashboardPage';
const MarketplacePage = () => <div className="page-placeholder">Marketplace - Coming Soon</div>;
const MarketplaceItemDetailPage = () => <div className="page-placeholder">Marketplace Item - Coming Soon</div>;
const ProjectsPage = () => <div className="page-placeholder">Projects - Coming Soon</div>;
const ProjectDetailPage = () => <div className="page-placeholder">Project Detail - Coming Soon</div>;
const FavoritesPage = () => <div className="page-placeholder">Favorites - Coming Soon</div>;
function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/marketplace" element={<Layout><MarketplacePage /></Layout>} />
        <Route path="/marketplace/:id" element={<Layout><MarketplaceItemDetailPage /></Layout>} />
        <Route path="/projects" element={<Layout><ProjectsPage /></Layout>} />
        <Route path="/projects/:id" element={<Layout><ProjectDetailPage /></Layout>} />
        <Route path="/favorites" element={<Layout><FavoritesPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;