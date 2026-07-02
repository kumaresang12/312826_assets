import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import HomePage from './pages/Homeid2237190Page';
import { lazy, Suspense } from 'react';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

const DashboardPage = lazy(() => Promise.resolve({ default: () => <div className="placeholder-page">Dashboard - Coming Soon</div> }));
const WorklistPage = lazy(() => Promise.resolve({ default: () => <div className="placeholder-page">Worklist - Coming Soon</div> }));
const MarketplacePage = lazy(() => Promise.resolve({ default: () => <div className="placeholder-page">Marketplace - Coming Soon</div> }));
const ProjectsPage = lazy(() => Promise.resolve({ default: () => <div className="placeholder-page">Projects - Coming Soon</div> }));
const FavoritesPage = lazy(() => Promise.resolve({ default: () => <div className="placeholder-page">Favorites - Coming Soon</div> }));
const ChatsPage = lazy(() => Promise.resolve({ default: () => <div className="placeholder-page">Chats - Coming Soon</div> }));
const LibraryPage = lazy(() => Promise.resolve({ default: () => <div className="placeholder-page">Library - Coming Soon</div> }));
const AgentCreationPage = lazy(() => Promise.resolve({ default: () => <div className="placeholder-page">Agent Creation - Coming Soon</div> }));
const ConnectorsPage = lazy(() => Promise.resolve({ default: () => <div className="placeholder-page">Connectors - Coming Soon</div> }));

export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Suspense fallback={<div className="loading-fallback">Loading...</div>}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
          <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
          <Route path="/marketplace" element={<Layout><MarketplacePage /></Layout>} />
          <Route path="/marketplace/:id" element={<Layout><MarketplacePage /></Layout>} />
          <Route path="/projects" element={<Layout><ProjectsPage /></Layout>} />
          <Route path="/projects/:id" element={<Layout><ProjectsPage /></Layout>} />
          <Route path="/favorites" element={<Layout><FavoritesPage /></Layout>} />
          <Route path="/chats" element={<Layout><ChatsPage /></Layout>} />
          <Route path="/chats/:id" element={<Layout><ChatsPage /></Layout>} />
          <Route path="/library" element={<Layout><LibraryPage /></Layout>} />
          <Route path="/agents/create" element={<Layout><AgentCreationPage /></Layout>} />
          <Route path="/agents/:id" element={<Layout><AgentCreationPage /></Layout>} />
          <Route path="/connectors" element={<Layout><ConnectorsPage /></Layout>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}