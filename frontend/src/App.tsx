import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import WorklistPage from './pages/1558wdefaultid0470Page';
import WorklistGroupedPage from './pages/WorklistGroupedPage';
function MarketplacePage() { return <div className="placeholder-page">Marketplace</div>; }
function MarketplaceItemDetailPage() { return <div className="placeholder-page">Marketplace Item</div>; }
function ProjectsPage() { return <div className="placeholder-page">Projects</div>; }
function ProjectDetailPage() { return <div className="placeholder-page">Project Detail</div>; }
function FavoritesPage() { return <div className="placeholder-page">Favorites</div>; }
function ChatsPage() { return <div className="placeholder-page">Chats</div>; }
function ChatDetailPage() { return <div className="placeholder-page">Chat Detail</div>; }
export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/worklist/grouped" element={<Layout><WorklistGroupedPage /></Layout>} />
        <Route path="/marketplace" element={<Layout><MarketplacePage /></Layout>} />
        <Route path="/marketplace/:id" element={<Layout><MarketplaceItemDetailPage /></Layout>} />
        <Route path="/projects" element={<Layout><ProjectsPage /></Layout>} />
        <Route path="/projects/:id" element={<Layout><ProjectDetailPage /></Layout>} />
        <Route path="/favorites" element={<Layout><FavoritesPage /></Layout>} />
        <Route path="/chats" element={<Layout><ChatsPage /></Layout>} />
        <Route path="/chats/:id" element={<Layout><ChatDetailPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}