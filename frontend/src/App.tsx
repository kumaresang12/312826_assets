import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Suspense, lazy } from 'react';
import Layout from './components/Layout';
const AIStartersPage = lazy(() => import('./pages/AIStartersPage'));
const WorklistPage = lazy(() => import('./pages/1558wdefault(id-0:470)Page'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const MarketplacePage = lazy(() => import('./pages/MarketplacePage'));
const MarketplaceDetailPage = lazy(() => import('./pages/MarketplaceDetailPage'));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage'));
const ProjectDetailPage = lazy(() => import('./pages/ProjectDetailPage'));
const FavoritesPage = lazy(() => import('./pages/FavoritesPage'));
const ArchivesPage = lazy(() => import('./pages/ArchivesPage'));
function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div className="loading-screen">Loading...</div>}>
        <Routes>
          <Route path="/" element={<Navigate to="/ai-starters" replace />} />
          <Route path="/ai-starters" element={<Layout><AIStartersPage /></Layout>} />
          <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
          <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
          <Route path="/marketplace" element={<Layout><MarketplacePage /></Layout>} />
          <Route path="/marketplace/:id" element={<Layout><MarketplaceDetailPage /></Layout>} />
          <Route path="/projects" element={<Layout><ProjectsPage /></Layout>} />
          <Route path="/projects/:id" element={<Layout><ProjectDetailPage /></Layout>} />
          <Route path="/favorites" element={<Layout><FavoritesPage /></Layout>} />
          <Route path="/archives" element={<Layout><ArchivesPage /></Layout>} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
export default App;