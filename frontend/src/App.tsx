import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import WorklistPage from './pages/1558wdefaultid0470Page';
import DashboardPage from './pages/DashboardPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function MarketplacePlaceholder() {
  return <div className="placeholder-page">Marketplace - Coming Soon</div>;
}
function ProjectsPlaceholder() {
  return <div className="placeholder-page">Projects - Coming Soon</div>;
}
function FavoritesPlaceholder() {
  return <div className="placeholder-page">Favorites - Coming Soon</div>;
}
function ChatPlaceholder() {
  return <div className="placeholder-page">Chat - Coming Soon</div>;
}
export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="worklist" element={<WorklistPage />} />
          <Route path="marketplace" element={<MarketplacePlaceholder />} />
          <Route path="marketplace/:id" element={<MarketplacePlaceholder />} />
          <Route path="projects" element={<ProjectsPlaceholder />} />
          <Route path="projects/:id" element={<ProjectsPlaceholder />} />
          <Route path="favorites" element={<FavoritesPlaceholder />} />
          <Route path="chat" element={<ChatPlaceholder />} />
          <Route path="chat/:id" element={<ChatPlaceholder />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}