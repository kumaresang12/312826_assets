import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import WorklistPage from './pages/1558wdefaultid0470Page';
import WorklistGroupedPage from './pages/WorklistGroupedPage';
import DashboardPage from './pages/DashboardPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function MarketplacePlaceholder() {
  return <div className="placeholder-page">Marketplace - Coming Soon</div>;
}
function MarketplaceDetailPlaceholder() {
  return <div className="placeholder-page">Marketplace Detail - Coming Soon</div>;
}
function ProjectsPlaceholder() {
  return <div className="placeholder-page">Projects - Coming Soon</div>;
}
function ProjectDetailPlaceholder() {
  return <div className="placeholder-page">Project Detail - Coming Soon</div>;
}
function FavoritesPlaceholder() {
  return <div className="placeholder-page">Favorites - Coming Soon</div>;
}
function ChatPlaceholder() {
  return <div className="placeholder-page">Chat - Coming Soon</div>;
}
function ChatDetailPlaceholder() {
  return <div className="placeholder-page">Chat Detail - Coming Soon</div>;
}

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/worklist/grouped" element={<Layout><WorklistGroupedPage /></Layout>} />
        <Route path="/marketplace" element={<Layout><MarketplacePlaceholder /></Layout>} />
        <Route path="/marketplace/:id" element={<Layout><MarketplaceDetailPlaceholder /></Layout>} />
        <Route path="/projects" element={<Layout><ProjectsPlaceholder /></Layout>} />
        <Route path="/projects/:id" element={<Layout><ProjectDetailPlaceholder /></Layout>} />
        <Route path="/favorites" element={<Layout><FavoritesPlaceholder /></Layout>} />
        <Route path="/chat" element={<Layout><ChatPlaceholder /></Layout>} />
        <Route path="/chat/:id" element={<Layout><ChatDetailPlaceholder /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;