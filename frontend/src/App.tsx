import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import WorklistPage from './pages/1558wdefault(id-0:470)Page';
import WorklistGroupedPage from './pages/WorklistGroupedPage';
import DashboardPage from './pages/DashboardPage';
const ProjectsPage = () => <div className="placeholder-page">Projects - Coming Soon</div>;
const ProjectDetailPage = () => <div className="placeholder-page">Project Detail - Coming Soon</div>;
const MarketplacePage = () => <div className="placeholder-page">Marketplace - Coming Soon</div>;
const MarketplaceDetailPage = () => <div className="placeholder-page">Marketplace Detail - Coming Soon</div>;
const FavoritesPage = () => <div className="placeholder-page">Favorites - Coming Soon</div>;
const ChatsPage = () => <div className="placeholder-page">Chats - Coming Soon</div>;
const ChatDetailPage = () => <div className="placeholder-page">Chat Detail - Coming Soon</div>;
function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="worklist" element={<WorklistPage />} />
          <Route path="worklist/grouped" element={<WorklistGroupedPage />} />
          <Route path="projects" element={<ProjectsPage />} />
          <Route path="projects/:id" element={<ProjectDetailPage />} />
          <Route path="marketplace" element={<MarketplacePage />} />
          <Route path="marketplace/:id" element={<MarketplaceDetailPage />} />
          <Route path="favorites" element={<FavoritesPage />} />
          <Route path="chats" element={<ChatsPage />} />
          <Route path="chats/:id" element={<ChatDetailPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
export default App;