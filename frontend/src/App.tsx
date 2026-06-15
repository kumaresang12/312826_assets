import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import DocumentsPage from './pages/DocumentsPage';
import DocumentDetailPage from './pages/DocumentDetailPage';
import ExtractionJobsPage from './pages/Extraction-jobsPage';
import ExtractionJobDetailPage from './pages/ExtractionJobDetailPage';
import ValidationRulesPage from './pages/Validation-rulesPage';
import ValidationRuleDetailPage from './pages/ValidationRuleDetailPage';
import WorkflowsPage from './pages/WorkflowsPage';
import WorkflowDetailPage from './pages/WorkflowDetailPage';
import AgentsPage from './pages/AgentsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/documents" element={<Layout><DocumentsPage /></Layout>} />
        <Route path="/documents/:id" element={<Layout><DocumentDetailPage /></Layout>} />
        <Route path="/extraction-jobs" element={<Layout><ExtractionJobsPage /></Layout>} />
        <Route path="/extraction-jobs/:id" element={<Layout><ExtractionJobDetailPage /></Layout>} />
        <Route path="/validation-rules" element={<Layout><ValidationRulesPage /></Layout>} />
        <Route path="/validation-rules/:id" element={<Layout><ValidationRuleDetailPage /></Layout>} />
        <Route path="/workflows" element={<Layout><WorkflowsPage /></Layout>} />
        <Route path="/workflows/:id" element={<Layout><WorkflowDetailPage /></Layout>} />
        <Route path="/agents" element={<Layout><AgentsPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;