import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import WorklistPage from './pages/1558wdefaultid0470Page';
import WorklistGroupedPage from './pages/WorklistGroupedPage';
import DashboardPage from './pages/DashboardPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function MarketplacePage() {
  return <div className="placeholder-page">Marketplace - Coming Soon</div>;
}
function ProjectsPage() {
  return <div className="placeholder-page">Projects - Coming Soon</div>;
}
function FavoritesPage() {
  return <div className="placeholder-page">Favorites - Coming Soon</div>;
}
function ChatPage() {
  return <div className="placeholder-page">Chat - Coming Soon</div>;
}

export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/worklist/grouped" element={<Layout><WorklistGroupedPage /></Layout>} />
        <Route path="/marketplace" element={<Layout><MarketplacePage /></Layout>} />
        <Route path="/projects" element={<Layout><ProjectsPage /></Layout>} />
        <Route path="/favorites" element={<Layout><FavoritesPage /></Layout>} />
        <Route path="/chat" element={<Layout><ChatPage /></Layout>} />
        <Route path="/chat/:id" element={<Layout><ChatPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}