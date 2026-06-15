import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import Layout from './components/Layout';
import DashboardLayout from './components/DashboardLayout';
import WorklistPage from './pages/1558wdefaultid0470Page';
import WorklistGroupedPage from './pages/WorklistGroupedPage';
import DashboardPage from './pages/DashboardPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

const ProjectsPage = lazy(() => Promise.resolve({ default: () => <div className="placeholder-page">Projects - Coming Soon</div> }));
const ProjectDetailPage = lazy(() => Promise.resolve({ default: () => <div className="placeholder-page">Project Detail - Coming Soon</div> }));
const MarketplacePage = lazy(() => Promise.resolve({ default: () => <div className="placeholder-page">Marketplace - Coming Soon</div> }));
const MarketplaceDetailPage = lazy(() => Promise.resolve({ default: () => <div className="placeholder-page">Marketplace Detail - Coming Soon</div> }));
const FavoritesPage = lazy(() => Promise.resolve({ default: () => <div className="placeholder-page">Favorites - Coming Soon</div> }));
const ChatsPage = lazy(() => Promise.resolve({ default: () => <div className="placeholder-page">Chats - Coming Soon</div> }));
const ChatDetailPage = lazy(() => Promise.resolve({ default: () => <div className="placeholder-page">Chat Detail - Coming Soon</div> }));

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Suspense fallback={<div className="loading-spinner">Loading...</div>}>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardLayout><DashboardPage /></DashboardLayout>} />
          <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
          <Route path="/worklist/grouped" element={<Layout><WorklistGroupedPage /></Layout>} />
          <Route path="/projects" element={<Layout><ProjectsPage /></Layout>} />
          <Route path="/projects/:id" element={<Layout><ProjectDetailPage /></Layout>} />
          <Route path="/marketplace" element={<Layout><MarketplacePage /></Layout>} />
          <Route path="/marketplace/:id" element={<Layout><MarketplaceDetailPage /></Layout>} />
          <Route path="/favorites" element={<Layout><FavoritesPage /></Layout>} />
          <Route path="/chats" element={<Layout><ChatsPage /></Layout>} />
          <Route path="/chats/:id" element={<Layout><ChatDetailPage /></Layout>} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;