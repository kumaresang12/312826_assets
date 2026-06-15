import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import ApplicationsPage from './pages/ApplicationsPage';
import SubmitPage from './pages/SubmitPage';
import DocumentsPage from './pages/DocumentsPage';
import RiskAssessmentsPage from './pages/Risk-assessmentsPage';
import ManualReviewPage from './pages/Manual-reviewPage';
import ApprovalsPage from './pages/ApprovalsPage';
import DecidePage from './pages/DecidePage';
import EscalatePage from './pages/EscalatePage';
import AppealPage from './pages/AppealPage';
import DisbursementsPage from './pages/DisbursementsPage';
import ProcessPage from './pages/ProcessPage';
import ReversePage from './pages/ReversePage';
import LoansPage from './pages/LoansPage';
import EmiSchedulePage from './pages/Emi-schedulePage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/applications" element={<Layout><ApplicationsPage /></Layout>} />
        <Route path="/applications/:id" element={<Layout><SubmitPage /></Layout>} />
        <Route path="/applications/:id/documents" element={<Layout><DocumentsPage /></Layout>} />
        <Route path="/risk-assessments" element={<Layout><RiskAssessmentsPage /></Layout>} />
        <Route path="/risk-assessments/:id" element={<Layout><ManualReviewPage /></Layout>} />
        <Route path="/approvals" element={<Layout><ApprovalsPage /></Layout>} />
        <Route path="/approvals/:id" element={<Layout><DecidePage /></Layout>} />
        <Route path="/approvals/:id/escalate" element={<Layout><EscalatePage /></Layout>} />
        <Route path="/approvals/:id/appeal" element={<Layout><AppealPage /></Layout>} />
        <Route path="/disbursements" element={<Layout><DisbursementsPage /></Layout>} />
        <Route path="/disbursements/:id" element={<Layout><ProcessPage /></Layout>} />
        <Route path="/disbursements/:id/reverse" element={<Layout><ReversePage /></Layout>} />
        <Route path="/loans" element={<Layout><LoansPage /></Layout>} />
        <Route path="/loans/:id" element={<Layout><EmiSchedulePage /></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;