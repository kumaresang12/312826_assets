import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import WorklistPage from './pages/1558wdefaultid0470Page';
import AIStartersPage from './pages/AIStartersPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function DashboardPage() {
  return <div className="placeholder-page"><h1>Dashboard</h1><p>Coming soon...</p></div>;
}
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
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/ai-starters" replace />} />
          <Route path="ai-starters" element={<AIStartersPage />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="worklist" element={<WorklistPage />} />
          <Route path="marketplace" element={<MarketplacePage />} />
          <Route path="marketplace/:id" element={<MarketplaceDetailPage />} />
          <Route path="projects" element={<ProjectsPage />} />
          <Route path="projects/:id" element={<ProjectDetailPage />} />
          <Route path="favorites" element={<FavoritesPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}