import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import Layout from './components/Layout';
const WorklistPage = lazy(() => import('./pages/1558wdefault(id-0:470)Page'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const MarketplacePage = lazy(() => Promise.resolve({ default: () => <div className="page-placeholder">Marketplace</div> }));
const MarketplaceItemDetailPage = lazy(() => Promise.resolve({ default: () => <div className="page-placeholder">Marketplace Item</div> }));
const ProjectsPage = lazy(() => Promise.resolve({ default: () => <div className="page-placeholder">Projects</div> }));
const ProjectDetailPage = lazy(() => Promise.resolve({ default: () => <div className="page-placeholder">Project Detail</div> }));
const FavoritesPage = lazy(() => Promise.resolve({ default: () => <div className="page-placeholder">Favorites</div> }));
const ChatsPage = lazy(() => Promise.resolve({ default: () => <div className="page-placeholder">Chats</div> }));
const ChatDetailPage = lazy(() => Promise.resolve({ default: () => <div className="page-placeholder">Chat Detail</div> }));
function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div className="loading-spinner">Loading...</div>}>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
          <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
          <Route path="/marketplace" element={<Layout><MarketplacePage /></Layout>} />
          <Route path="/marketplace/:id" element={<Layout><MarketplaceItemDetailPage /></Layout>} />
          <Route path="/projects" element={<Layout><ProjectsPage /></Layout>} />
          <Route path="/projects/:id" element={<Layout><ProjectDetailPage /></Layout>} />
          <Route path="/favorites" element={<Layout><FavoritesPage /></Layout>} />
          <Route path="/chats" element={<Layout><ChatsPage /></Layout>} />
          <Route path="/chats/:id" element={<Layout><ChatDetailPage /></Layout>} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
export default App;