import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import WorklistPage from './pages/1558wdefault(id-0:470)Page';
import DashboardPage from './pages/DashboardPage';
const MarketplacePage = () => <div className="page-placeholder">Marketplace</div>;
const MarketplaceDetailPage = () => <div className="page-placeholder">Marketplace Detail</div>;
const ProjectsPage = () => <div className="page-placeholder">Projects</div>;
const ProjectDetailPage = () => <div className="page-placeholder">Project Detail</div>;
const FavoritesPage = () => <div className="page-placeholder">Favorites</div>;
const ChatPage = () => <div className="page-placeholder">Chat</div>;
function App() {
  return (
    <BrowserRouter>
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
          <Route path="chat/:id" element={<ChatPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
export default App;