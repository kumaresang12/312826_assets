import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import Layout from './components/Layout';
const WorklistPage = lazy(() => import('./pages/1558wdefault(id-0:470)Page'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const MarketplacePage = lazy(() => Promise.resolve({ default: () => <div className="placeholder-page"><h1>Marketplace</h1><p>Coming soon...</p></div> }));
const MarketplaceDetailPage = lazy(() => Promise.resolve({ default: () => <div className="placeholder-page"><h1>Marketplace Detail</h1><p>Coming soon...</p></div> }));
const ProjectsPage = lazy(() => Promise.resolve({ default: () => <div className="placeholder-page"><h1>Projects</h1><p>Coming soon...</p></div> }));
const ProjectDetailPage = lazy(() => Promise.resolve({ default: () => <div className="placeholder-page"><h1>Project Detail</h1><p>Coming soon...</p></div> }));
const FavoritesPage = lazy(() => Promise.resolve({ default: () => <div className="placeholder-page"><h1>Favorites</h1><p>Coming soon...</p></div> }));
const ChatPage = lazy(() => Promise.resolve({ default: () => <div className="placeholder-page"><h1>Chat</h1><p>Coming soon...</p></div> }));
function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div className="loading-spinner">Loading...</div>}>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
          <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
          <Route path="/marketplace" element={<Layout><MarketplacePage /></Layout>} />
          <Route path="/marketplace/:id" element={<Layout><MarketplaceDetailPage /></Layout>} />
          <Route path="/projects" element={<Layout><ProjectsPage /></Layout>} />
          <Route path="/projects/:id" element={<Layout><ProjectDetailPage /></Layout>} />
          <Route path="/favorites" element={<Layout><FavoritesPage /></Layout>} />
          <Route path="/chat/:id" element={<Layout><ChatPage /></Layout>} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
export default App;