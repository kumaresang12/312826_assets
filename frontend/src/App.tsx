import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import WorklistPage from './pages/1558wdefaultid0470Page';
import WorklistGroupedPage from './pages/WorklistGroupedPage';
import AIStartersPage from './pages/AIStartersPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function DashboardPage() {
  return <div className="placeholder-page"><h2>Dashboard</h2><p>Coming soon...</p></div>;
}
function MarketplacePage() {
  return <div className="placeholder-page"><h2>Marketplace</h2><p>Coming soon...</p></div>;
}
function MarketplaceDetailPage() {
  return <div className="placeholder-page"><h2>Marketplace Item</h2><p>Coming soon...</p></div>;
}
function ProjectsPage() {
  return <div className="placeholder-page"><h2>Projects</h2><p>Coming soon...</p></div>;
}
function ProjectDetailPage() {
  return <div className="placeholder-page"><h2>Project Detail</h2><p>Coming soon...</p></div>;
}
function FavoritesPage() {
  return <div className="placeholder-page"><h2>Favorites</h2><p>Coming soon...</p></div>;
}
function ChatPage() {
  return <div className="placeholder-page"><h2>Chats</h2><p>Coming soon...</p></div>;
}
function ChatDetailPage() {
  return <div className="placeholder-page"><h2>Chat</h2><p>Coming soon...</p></div>;
}
function TaskDetailPage() {
  return <div className="placeholder-page"><h2>Task Detail</h2><p>Coming soon...</p></div>;
}

export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/ai-starters" replace />} />
        <Route path="/ai-starters" element={<Layout><AIStartersPage /></Layout>} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/worklist/grouped" element={<Layout><WorklistGroupedPage /></Layout>} />
        <Route path="/worklist/:id" element={<Layout><TaskDetailPage /></Layout>} />
        <Route path="/marketplace" element={<Layout><MarketplacePage /></Layout>} />
        <Route path="/marketplace/:id" element={<Layout><MarketplaceDetailPage /></Layout>} />
        <Route path="/projects" element={<Layout><ProjectsPage /></Layout>} />
        <Route path="/projects/:id" element={<Layout><ProjectDetailPage /></Layout>} />
        <Route path="/favorites" element={<Layout><FavoritesPage /></Layout>} />
        <Route path="/chat" element={<Layout><ChatPage /></Layout>} />
        <Route path="/chat/:id" element={<Layout><ChatDetailPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}