import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import Layout from './components/Layout';
import HomePage from './pages/Homeid2237190Page';

const DashboardPage = lazy(() => Promise.resolve({ default: () => <div>Dashboard</div> }));
const WorklistPage = lazy(() => Promise.resolve({ default: () => <div>Worklist</div> }));
const MarketplacePage = lazy(() => Promise.resolve({ default: () => <div>Marketplace</div> }));
const MarketplaceAgentDetailPage = lazy(() => Promise.resolve({ default: () => <div>Marketplace Agent Detail</div> }));
const ProjectsPage = lazy(() => Promise.resolve({ default: () => <div>Projects</div> }));
const ProjectDetailPage = lazy(() => Promise.resolve({ default: () => <div>Project Detail</div> }));
const FavoritesPage = lazy(() => Promise.resolve({ default: () => <div>Favorites</div> }));
const ChatPage = lazy(() => Promise.resolve({ default: () => <div>Chat</div> }));
const AgentCreationWizard = lazy(() => Promise.resolve({ default: () => <div>Agent Creation</div> }));
const AgentEditPage = lazy(() => Promise.resolve({ default: () => <div>Agent Edit</div> }));

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Suspense fallback={<div className="loading-spinner">Loading...</div>}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
          <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
          <Route path="/marketplace" element={<Layout><MarketplacePage /></Layout>} />
          <Route path="/marketplace/:id" element={<Layout><MarketplaceAgentDetailPage /></Layout>} />
          <Route path="/projects" element={<Layout><ProjectsPage /></Layout>} />
          <Route path="/projects/:id" element={<Layout><ProjectDetailPage /></Layout>} />
          <Route path="/favorites" element={<Layout><FavoritesPage /></Layout>} />
          <Route path="/chats/:id" element={<Layout><ChatPage /></Layout>} />
          <Route path="/agents/create" element={<AgentCreationWizard />} />
          <Route path="/agents/:id/edit" element={<AgentEditPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;