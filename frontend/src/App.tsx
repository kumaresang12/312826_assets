import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import WorklistPage from './pages/1558wdefault(id-0:470)Page';
import { lazy, Suspense } from 'react';

const AIStartersPage = lazy(() => import('./pages/AIStartersPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const MarketplacePage = lazy(() => import('./pages/MarketplacePage'));
const MarketplaceDetailPage = lazy(() => import('./pages/MarketplaceDetailPage'));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage'));
const ProjectDetailPage = lazy(() => import('./pages/ProjectDetailPage'));
const FavoritesPage = lazy(() => import('./pages/FavoritesPage'));

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/ai-starters" replace />} />
          <Route path="ai-starters" element={<Suspense fallback={<div className="loading">Loading...</div>}><AIStartersPage /></Suspense>} />
          <Route path="dashboard" element={<Suspense fallback={<div className="loading">Loading...</div>}><DashboardPage /></Suspense>} />
          <Route path="worklist" element={<WorklistPage />} />
          <Route path="marketplace" element={<Suspense fallback={<div className="loading">Loading...</div>}><MarketplacePage /></Suspense>} />
          <Route path="marketplace/:id" element={<Suspense fallback={<div className="loading">Loading...</div>}><MarketplaceDetailPage /></Suspense>} />
          <Route path="projects" element={<Suspense fallback={<div className="loading">Loading...</div>}><ProjectsPage /></Suspense>} />
          <Route path="projects/:id" element={<Suspense fallback={<div className="loading">Loading...</div>}><ProjectDetailPage /></Suspense>} />
          <Route path="favorites" element={<Suspense fallback={<div className="loading">Loading...</div>}><FavoritesPage /></Suspense>} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;