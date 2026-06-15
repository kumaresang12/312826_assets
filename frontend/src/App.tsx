import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import Layout from './components/Layout';
import WorklistPage from './pages/1558wdefaultid0470Page';
import AIStartersPage from './pages/AIStartersPage';

const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const MarketplacePage = lazy(() => import('./pages/MarketplacePage'));
const MarketplaceDetailPage = lazy(() => import('./pages/MarketplaceDetailPage'));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage'));
const ProjectDetailPage = lazy(() => import('./pages/ProjectDetailPage'));
const FavoritesPage = lazy(() => import('./pages/FavoritesPage'));
const ChatPage = lazy(() => import('./pages/ChatPage'));
const ChatDetailPage = lazy(() => import('./pages/ChatDetailPage'));

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Suspense fallback={<div className="loading-spinner">Loading...</div>}>
        <Routes>
          <Route path="/" element={<Navigate to="/ai-starters" replace />} />
          <Route path="/ai-starters" element={<Layout><AIStartersPage /></Layout>} />
          <Route path="/dashboard" element={<Layout><Suspense fallback={<div className="loading-spinner">Loading...</div>}><DashboardPage /></Suspense></Layout>} />
          <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
          <Route path="/marketplace" element={<Layout><Suspense fallback={<div className="loading-spinner">Loading...</div>}><MarketplacePage /></Suspense></Layout>} />
          <Route path="/marketplace/:id" element={<Layout><Suspense fallback={<div className="loading-spinner">Loading...</div>}><MarketplaceDetailPage /></Suspense></Layout>} />
          <Route path="/projects" element={<Layout><Suspense fallback={<div className="loading-spinner">Loading...</div>}><ProjectsPage /></Suspense></Layout>} />
          <Route path="/projects/:id" element={<Layout><Suspense fallback={<div className="loading-spinner">Loading...</div>}><ProjectDetailPage /></Suspense></Layout>} />
          <Route path="/favorites" element={<Layout><Suspense fallback={<div className="loading-spinner">Loading...</div>}><FavoritesPage /></Suspense></Layout>} />
          <Route path="/chat" element={<Layout><Suspense fallback={<div className="loading-spinner">Loading...</div>}><ChatPage /></Suspense></Layout>} />
          <Route path="/chat/:id" element={<Layout><Suspense fallback={<div className="loading-spinner">Loading...</div>}><ChatDetailPage /></Suspense></Layout>} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;