import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import WorklistPage from './pages/1558wdefaultid0470Page';
import WorklistGroupedPage from './pages/WorklistGroupedPage';
import HomePage from './pages/HomePage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function DashboardPage() {
  return <div className="placeholder-page">Dashboard - Coming Soon</div>;
}
function MarketplacePage() {
  return <div className="placeholder-page">Marketplace - Coming Soon</div>;
}
function MarketplaceItemDetailPage() {
  return <div className="placeholder-page">Marketplace Item Detail - Coming Soon</div>;
}
function ProjectsPage() {
  return <div className="placeholder-page">Projects - Coming Soon</div>;
}
function ProjectDetailPage() {
  return <div className="placeholder-page">Project Detail - Coming Soon</div>;
}
function FavoritesPage() {
  return <div className="placeholder-page">Favorites - Coming Soon</div>;
}
function ChatsPage() {
  return <div className="placeholder-page">Chats - Coming Soon</div>;
}
function ChatDetailPage() {
  return <div className="placeholder-page">Chat Detail - Coming Soon</div>;
}

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/worklist/grouped" element={<Layout><WorklistGroupedPage /></Layout>} />
        <Route path="/marketplace" element={<Layout><MarketplacePage /></Layout>} />
        <Route path="/marketplace/:id" element={<Layout><MarketplaceItemDetailPage /></Layout>} />
        <Route path="/projects" element={<Layout><ProjectsPage /></Layout>} />
        <Route path="/projects/:id" element={<Layout><ProjectDetailPage /></Layout>} />
        <Route path="/favorites" element={<Layout><FavoritesPage /></Layout>} />
        <Route path="/chats" element={<Layout><ChatsPage /></Layout>} />
        <Route path="/chats/:id" element={<Layout><ChatDetailPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;