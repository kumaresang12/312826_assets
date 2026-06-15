import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import WorklistPage from './pages/1558wdefaultid0470Page';
import WorklistGroupedPage from './pages/WorklistGroupedPage';
import DashboardPage from './pages/DashboardPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function MarketplacePlaceholder() {
  return <div className="placeholder-page"><h2>Marketplace</h2><p>Coming soon...</p></div>;
}
function MarketplaceDetailPlaceholder() {
  return <div className="placeholder-page"><h2>Marketplace Item</h2><p>Coming soon...</p></div>;
}
function ProjectsPlaceholder() {
  return <div className="placeholder-page"><h2>Projects</h2><p>Coming soon...</p></div>;
}
function ProjectDetailPlaceholder() {
  return <div className="placeholder-page"><h2>Project Detail</h2><p>Coming soon...</p></div>;
}
function FavoritesPlaceholder() {
  return <div className="placeholder-page"><h2>Favorites</h2><p>Coming soon...</p></div>;
}
function ChatPlaceholder() {
  return <div className="placeholder-page"><h2>Chat</h2><p>Coming soon...</p></div>;
}
export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="worklist" element={<WorklistPage />} />
          <Route path="worklist/grouped" element={<WorklistGroupedPage />} />
          <Route path="marketplace" element={<MarketplacePlaceholder />} />
          <Route path="marketplace/:id" element={<MarketplaceDetailPlaceholder />} />
          <Route path="projects" element={<ProjectsPlaceholder />} />
          <Route path="projects/:id" element={<ProjectDetailPlaceholder />} />
          <Route path="favorites" element={<FavoritesPlaceholder />} />
          <Route path="chat/:id" element={<ChatPlaceholder />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}