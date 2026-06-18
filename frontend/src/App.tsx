import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { BASE } from './api-client';
import HomePage from './pages/HomePage';
import WorklistPage from './pages/WorklistPage';
import MarketplacePage from './pages/MarketplacePage';
import ProjectsPage from './pages/ProjectsPage';
import FavoritesPage from './pages/FavoritesPage';
import AgentCreateIdentityPage from './pages/AgentCreateIdentityPage';
import NotificationsPage from './pages/NotificationsPage';

const basename = BASE || '/';

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/worklist" element={<WorklistPage />} />
        <Route path="/marketplace" element={<MarketplacePage />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/favorites" element={<FavoritesPage />} />
        <Route path="/agents/create" element={<AgentCreateIdentityPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
