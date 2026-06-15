import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { BASE } from './api-client';
import Layout from './components/Layout';
import WorklistPage from './pages/1558wdefaultid0470Page';
import WorklistGroupedPage from './pages/WorklistGroupedPage';
import AIHomePage from './pages/AIHomePage';

const basename = BASE;

function MarketplacePage() {
  return <div className="placeholder-page">Marketplace - Coming Soon</div>;
}
function MarketplaceItemDetailPage() {
  return <div className="placeholder-page">Marketplace Item Detail - Coming Soon</div>;
}
function ProjectsPage() {
  return <div className="placeholder-page">Projects - Coming Soon</div>;
}
function ProjectDetailPage() {
  return <div className="placeholder-page">Project Detail - Coming Soon</div>;
}
function FavoritesPage() {
  return <div className="placeholder-page">Favorites - Coming Soon</div>;
}

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/ai-starters" replace />} />
        <Route path="/ai-starters" element={<Layout><AIHomePage /></Layout>} />
        <Route path="/dashboard" element={<Layout><AIHomePage /></Layout>} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/worklist/grouped" element={<Layout><WorklistGroupedPage /></Layout>} />
        <Route path="/marketplace" element={<Layout><MarketplacePage /></Layout>} />
        <Route path="/marketplace/:id" element={<Layout><MarketplaceItemDetailPage /></Layout>} />
        <Route path="/projects" element={<Layout><ProjectsPage /></Layout>} />
        <Route path="/projects/:id" element={<Layout><ProjectDetailPage /></Layout>} />
        <Route path="/favorites" element={<Layout><FavoritesPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;