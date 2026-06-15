import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import WorklistPage from './pages/1558wdefaultid0470Page';
import WorklistGroupedPage from './pages/WorklistGroupedPage';
import AIStartersPage from './pages/AIStartersPage';
import { lazy, Suspense } from 'react';

const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage'));
const ProjectDetailPage = lazy(() => import('./pages/ProjectDetailPage'));
const MarketplacePage = lazy(() => import('./pages/MarketplacePage'));
const MarketplaceItemDetailPage = lazy(() => import('./pages/MarketplaceItemDetailPage'));
const FavoritesPage = lazy(() => import('./pages/FavoritesPage'));

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/ai-starters" replace />} />
        <Route path="/ai-starters" element={<Layout><AIStartersPage /></Layout>} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/worklist/grouped" element={<Layout><WorklistGroupedPage /></Layout>} />
        <Route path="/dashboard" element={<Layout><Suspense fallback={<div className="page-loading">Loading...</div>}><DashboardPage /></Suspense></Layout>} />
        <Route path="/projects" element={<Layout><Suspense fallback={<div className="page-loading">Loading...</div>}><ProjectsPage /></Suspense></Layout>} />
        <Route path="/projects/:id" element={<Layout><Suspense fallback={<div className="page-loading">Loading...</div>}><ProjectDetailPage /></Suspense></Layout>} />
        <Route path="/marketplace" element={<Layout><Suspense fallback={<div className="page-loading">Loading...</div>}><MarketplacePage /></Suspense></Layout>} />
        <Route path="/marketplace/:id" element={<Layout><Suspense fallback={<div className="page-loading">Loading...</div>}><MarketplaceItemDetailPage /></Suspense></Layout>} />
        <Route path="/favorites" element={<Layout><Suspense fallback={<div className="page-loading">Loading...</div>}><FavoritesPage /></Suspense></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;