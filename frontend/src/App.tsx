import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { BASE } from './api-client';
import { AgentCreationWizardProvider } from './contexts/AgentCreationWizardContext';
import HomePage from './pages/HomePage';
import WorklistPage from './pages/WorklistPage';
import MarketplacePage from './pages/MarketplacePage';
import ProjectsPage from './pages/ProjectsPage';
import FavoritesPage from './pages/FavoritesPage';
import AgentCreateIdentityPage from './pages/AgentCreateIdentityPage';
import NotificationsPage from './pages/NotificationsPage';
import FAQListPage from './pages/FAQListPage';
import SupportGuidesPage from './pages/SupportGuidesPage';
import AgentCreateInstructionsPage from './pages/AgentCreateInstructionsPage';
import AgentCreateIntelligencePage from './pages/AgentCreateIntelligencePage';
import AgentCreateKnowledgePage from './pages/AgentCreateKnowledgePage';
import AgentCreatePreviewPage from './pages/AgentCreatePreviewPage';
import AgentCreatePublishPage from './pages/AgentCreatePublishPage';

const basename = BASE || '/';


function AgentCreationWizardWrapper() {
  return <AgentCreationWizardProvider><Outlet /></AgentCreationWizardProvider>;
}

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/worklist" element={<WorklistPage />} />
        <Route path="/marketplace" element={<MarketplacePage />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/favorites" element={<FavoritesPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/help/faqs" element={<FAQListPage />} />
        <Route path="/help/guides" element={<SupportGuidesPage />} />
        <Route element={<AgentCreationWizardWrapper />}>
          <Route path="/agents/create" element={<AgentCreateIdentityPage />} />
          <Route path="/agents/create/instructions" element={<AgentCreateInstructionsPage />} />
          <Route path="/agents/create/intelligence" element={<AgentCreateIntelligencePage />} />
          <Route path="/agents/create/knowledge" element={<AgentCreateKnowledgePage />} />
          <Route path="/agents/create/preview" element={<AgentCreatePreviewPage />} />
          <Route path="/agents/create/publish" element={<AgentCreatePublishPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
