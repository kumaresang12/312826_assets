import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Homeid2237190Page from './pages/Homeid2237190Page';
import AgentCreationIdentityPage from './pages/AgentCreationIdentityPage';
import AgentCreationInstructionsPage from './pages/AgentCreationInstructionsPage';
import AgentCreationKnowledgePage from './pages/AgentCreationKnowledgePage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><Homeid2237190Page /></Layout>} />
        <Route path="/dashboard" element={<Layout><Homeid2237190Page /></Layout>} />
        <Route path="/worklist" element={<Layout><Homeid2237190Page /></Layout>} />
        <Route path="/marketplace" element={<Layout><Homeid2237190Page /></Layout>} />
        <Route path="/projects" element={<Layout><Homeid2237190Page /></Layout>} />
        <Route path="/favorites" element={<Layout><Homeid2237190Page /></Layout>} />
        <Route path="/agent-creation" element={<AgentCreationIdentityPage />} />
        <Route path="/agent-creation/instructions" element={<AgentCreationInstructionsPage />} />
        <Route path="/agent-creation/knowledge" element={<AgentCreationKnowledgePage />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;