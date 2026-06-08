import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import Layout from './components/Layout';
const WorklistPage = lazy(() => import('./pages/1558wdefault(id-0:470)Page'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const MarketplacePage = lazy(() => Promise.resolve({ default: () => <div className="page-placeholder">Marketplace - Coming Soon</div> }));
const MarketplaceDetailPage = lazy(() => Promise.resolve({ default: () => <div className="page-placeholder">Marketplace Detail - Coming Soon</div> }));
const ProjectsPage = lazy(() => Promise.resolve({ default: () => <div className="page-placeholder">Projects - Coming Soon</div> }));
const ProjectDetailPage = lazy(() => Promise.resolve({ default: () => <div className="page-placeholder">Project Detail - Coming Soon</div> }));
const FavoritesPage = lazy(() => Promise.resolve({ default: () => <div className="page-placeholder">Favorites - Coming Soon</div> }));
function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div className="loading-screen">Loading...</div>}>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="worklist" element={<WorklistPage />} />
            <Route path="marketplace" element={<MarketplacePage />} />
            <Route path="marketplace/:id" element={<MarketplaceDetailPage />} />
            <Route path="projects" element={<ProjectsPage />} />
            <Route path="projects/:id" element={<ProjectDetailPage />} />
            <Route path="favorites" element={<FavoritesPage />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
export default App;