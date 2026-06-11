import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import WorklistPage from './pages/1558wdefaultid0470Page';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function ProjectsPlaceholder() {
  return <div className="placeholder-page">Projects - Coming Soon</div>;
}
function MarketplacePlaceholder() {
  return <div className="placeholder-page">Marketplace - Coming Soon</div>;
}
function FavoritesPlaceholder() {
  return <div className="placeholder-page">Favorites - Coming Soon</div>;
}
function ChatsPlaceholder() {
  return <div className="placeholder-page">Chats - Coming Soon</div>;
}
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="worklist" element={<WorklistPage />} />
          <Route path="projects" element={<ProjectsPlaceholder />} />
          <Route path="projects/:id" element={<ProjectsPlaceholder />} />
          <Route path="marketplace" element={<MarketplacePlaceholder />} />
          <Route path="marketplace/:id" element={<MarketplacePlaceholder />} />
          <Route path="favorites" element={<FavoritesPlaceholder />} />
          <Route path="chats" element={<ChatsPlaceholder />} />
          <Route path="chats/:id" element={<ChatsPlaceholder />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
export default App;