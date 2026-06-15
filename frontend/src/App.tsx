import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import WorklistPage from './pages/1558wdefaultid0470Page';
import WorklistTreePage from './pages/WorklistTreePage';
import DashboardPage from './pages/DashboardPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function MarketplacePage() {
  return <div className="placeholder-page"><h1>Marketplace</h1><p>Coming soon...</p></div>;
}
function MarketplaceItemDetailPage() {
  return <div className="placeholder-page"><h1>Marketplace Item</h1><p>Coming soon...</p></div>;
}
function ProjectsPage() {
  return <div className="placeholder-page"><h1>Projects</h1><p>Coming soon...</p></div>;
}
function ProjectDetailPage() {
  return <div className="placeholder-page"><h1>Project Detail</h1><p>Coming soon...</p></div>;
}
function FavoritesPage() {
  return <div className="placeholder-page"><h1>Favorites</h1><p>Coming soon...</p></div>;
}
function ChatPage() {
  return <div className="placeholder-page"><h1>Chat</h1><p>Coming soon...</p></div>;
}

export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/worklist/tree" element={<Layout><WorklistTreePage /></Layout>} />
        <Route path="/marketplace" element={<Layout><MarketplacePage /></Layout>} />
        <Route path="/marketplace/:id" element={<Layout><MarketplaceItemDetailPage /></Layout>} />
        <Route path="/projects" element={<Layout><ProjectsPage /></Layout>} />
        <Route path="/projects/:id" element={<Layout><ProjectDetailPage /></Layout>} />
        <Route path="/favorites" element={<Layout><FavoritesPage /></Layout>} />
        <Route path="/chat" element={<Layout><ChatPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}