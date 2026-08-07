import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import CandidatesPage from './pages/CandidatesPage';
import CandidateDetailPage from './pages/CandidateDetailPage';
import EmailTemplatesPage from './pages/Email-templatesPage';
import EmailTemplateDetailPage from './pages/EmailTemplateDetailPage';
import RejectionEmailsPage from './pages/Rejection-emailsPage';
import RejectionEmailDetailPage from './pages/RejectionEmailDetailPage';
import AuditLogsPage from './pages/Audit-logsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/rejection-emails" element={<Layout><RejectionEmailsPage /></Layout>} />
        <Route path="/rejection-emails/:id" element={<Layout><RejectionEmailDetailPage /></Layout>} />
        <Route path="/candidates" element={<Layout><CandidatesPage /></Layout>} />
        <Route path="/candidates/:id" element={<Layout><CandidateDetailPage /></Layout>} />
        <Route path="/email-templates" element={<Layout><EmailTemplatesPage /></Layout>} />
        <Route path="/email-templates/:id" element={<Layout><EmailTemplateDetailPage /></Layout>} />
        <Route path="/audit-logs" element={<Layout><AuditLogsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;