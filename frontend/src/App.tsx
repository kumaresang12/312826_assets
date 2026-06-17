import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { BASE } from './api-client';
import DashboardPage from './pages/DashboardPage';
import WorklistPage from './pages/WorklistPage';
import MarketplacePage from './pages/MarketplacePage';
import ProjectsPage from './pages/ProjectsPage';
import FavoritesPage from './pages/FavoritesPage';
import MarketplaceItemDetailPage from './pages/MarketplaceItemDetailPage';
import ProjectDetailPage from './pages/ProjectDetailPage';

const basename = BASE || '/';

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/worklist" element={<WorklistPage />} />
        <Route path="/marketplace" element={<MarketplacePage />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/favorites" element={<FavoritesPage />} />
        <Route path="/marketplace/:itemId" element={<MarketplaceItemDetailPage />} />
        <Route path="/projects/:projectId" element={<ProjectDetailPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
