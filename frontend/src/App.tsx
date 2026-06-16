import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import Layout from './components/Layout';
import Desktop95Page from './pages/Desktop95id03786Page';
import WorklistFlatViewPage from './pages/WorklistFlatViewPage';
import WorklistGroupedViewPage from './pages/WorklistGroupedViewPage';

const MarketplacePage = lazy(() => Promise.resolve({ default: () => <div>Marketplace Page - Coming Soon</div> }));
const MarketplaceItemDetailPage = lazy(() => Promise.resolve({ default: () => <div>Marketplace Item Detail - Coming Soon</div> }));
const ProjectsPage = lazy(() => Promise.resolve({ default: () => <div>Projects Page - Coming Soon</div> }));
const ProjectDetailPage = lazy(() => Promise.resolve({ default: () => <div>Project Detail - Coming Soon</div> }));
const FavoritesPage = lazy(() => Promise.resolve({ default: () => <div>Favorites Page - Coming Soon</div> }));
const ChatPage = lazy(() => Promise.resolve({ default: () => <div>Chat Page - Coming Soon</div> }));
const ArchivesPage = lazy(() => Promise.resolve({ default: () => <div>Archives Page - Coming Soon</div> }));

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Suspense fallback={<div className="loading-spinner">Loading...</div>}>
        <Routes>
          <Route path="/" element={<Layout><Desktop95Page /></Layout>} />
          <Route path="/dashboard" element={<Navigate to="/" replace />} />
          <Route path="/worklist" element={<Layout><WorklistFlatViewPage /></Layout>} />
          <Route path="/worklist/grouped" element={<Layout><WorklistGroupedViewPage /></Layout>} />
          <Route path="/marketplace" element={<Layout><MarketplacePage /></Layout>} />
          <Route path="/marketplace/:id" element={<Layout><MarketplaceItemDetailPage /></Layout>} />
          <Route path="/projects" element={<Layout><ProjectsPage /></Layout>} />
          <Route path="/projects/:id" element={<Layout><ProjectDetailPage /></Layout>} />
          <Route path="/favorites" element={<Layout><FavoritesPage /></Layout>} />
          <Route path="/chat/:id" element={<Layout><ChatPage /></Layout>} />
          <Route path="/archives" element={<Layout><ArchivesPage /></Layout>} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;