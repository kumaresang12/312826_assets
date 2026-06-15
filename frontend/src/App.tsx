import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import CustomersPage from './pages/CustomersPage';
import AddressesPage from './pages/AddressesPage';
import EmploymentPage from './pages/EmploymentPage';
import FinancialDetailsPage from './pages/Financial-detailsPage';
import LoanApplicationsPage from './pages/Loan-applicationsPage';
import SubmitPage from './pages/SubmitPage';
import DocumentsPage from './pages/DocumentsPage';
import RiskAssessmentsPage from './pages/Risk-assessmentsPage';
import CreditScoresPage from './pages/Credit-scoresPage';
import ApprovalWorkflowsPage from './pages/Approval-workflowsPage';
import ApprovePage from './pages/ApprovePage';
import RejectPage from './pages/RejectPage';
import EscalatePage from './pages/EscalatePage';
import ApprovalRulesPage from './pages/Approval-rulesPage';
import DisbursementsPage from './pages/DisbursementsPage';
import RetryPage from './pages/RetryPage';
import BeneficiariesPage from './pages/BeneficiariesPage';
import VerifyPage from './pages/VerifyPage';
import EmiSchedulesPage from './pages/Emi-schedulesPage';
import EmiPaymentsPage from './pages/Emi-paymentsPage';
import LoansPage from './pages/LoansPage';
import PrepayPage from './pages/PrepayPage';
import StatusHistoryPage from './pages/Status-historyPage';
import NotificationsPage from './pages/NotificationsPage';
import MarkReadPage from './pages/Mark-readPage';
import SummaryPage from './pages/SummaryPage';
import ApplicationTrendsPage from './pages/Application-trendsPage';
import DisbursementStatsPage from './pages/Disbursement-statsPage';
import CollectionPerformancePage from './pages/Collection-performancePage';
import LoanPortfolioPage from './pages/Loan-portfolioPage';
import DelinquencyPage from './pages/DelinquencyPage';
import DisbursementPage from './pages/DisbursementPage';
import AuditLogsPage from './pages/Audit-logsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/customers" element={<Layout><CustomersPage /></Layout>} />
        <Route path="/customers/:customerId/addresses" element={<Layout><AddressesPage /></Layout>} />
        <Route path="/customers/:customerId/employment" element={<Layout><EmploymentPage /></Layout>} />
        <Route path="/customers/:customerId/financial-details" element={<Layout><FinancialDetailsPage /></Layout>} />
        <Route path="/loan-applications" element={<Layout><LoanApplicationsPage /></Layout>} />
        <Route path="/loan-applications/:applicationId" element={<Layout><SubmitPage /></Layout>} />
        <Route path="/loan-applications/:applicationId/documents" element={<Layout><DocumentsPage /></Layout>} />
        <Route path="/risk-assessments" element={<Layout><RiskAssessmentsPage /></Layout>} />
        <Route path="/risk-assessments/:assessmentId" element={<Layout><ApprovePage /></Layout>} />
        <Route path="/credit-scores" element={<Layout><CreditScoresPage /></Layout>} />
        <Route path="/approval-workflows" element={<Layout><ApprovalWorkflowsPage /></Layout>} />
        <Route path="/approval-workflows/:workflowId" element={<Layout><RejectPage /></Layout>} />
        <Route path="/approval-workflows/:workflowId/escalate" element={<Layout><EscalatePage /></Layout>} />
        <Route path="/approval-rules" element={<Layout><ApprovalRulesPage /></Layout>} />
        <Route path="/disbursements" element={<Layout><DisbursementsPage /></Layout>} />
        <Route path="/disbursements/:disbursementId" element={<Layout><RetryPage /></Layout>} />
        <Route path="/beneficiaries" element={<Layout><BeneficiariesPage /></Layout>} />
        <Route path="/beneficiaries/:beneficiaryId" element={<Layout><VerifyPage /></Layout>} />
        <Route path="/emi-schedules" element={<Layout><EmiSchedulesPage /></Layout>} />
        <Route path="/emi-payments" element={<Layout><EmiPaymentsPage /></Layout>} />
        <Route path="/loans" element={<Layout><LoansPage /></Layout>} />
        <Route path="/loans/:loanId" element={<Layout><PrepayPage /></Layout>} />
        <Route path="/loans/:loanId/status-history" element={<Layout><StatusHistoryPage /></Layout>} />
        <Route path="/notifications" element={<Layout><NotificationsPage /></Layout>} />
        <Route path="/notifications/:notificationId" element={<Layout><MarkReadPage /></Layout>} />
        <Route path="/reports/summary" element={<Layout><SummaryPage /></Layout>} />
        <Route path="/reports/application-trends" element={<Layout><ApplicationTrendsPage /></Layout>} />
        <Route path="/reports/disbursement-stats" element={<Layout><DisbursementStatsPage /></Layout>} />
        <Route path="/reports/collection-performance" element={<Layout><CollectionPerformancePage /></Layout>} />
        <Route path="/reports/loan-portfolio" element={<Layout><LoanPortfolioPage /></Layout>} />
        <Route path="/reports/delinquency" element={<Layout><DelinquencyPage /></Layout>} />
        <Route path="/reports/disbursement" element={<Layout><DisbursementPage /></Layout>} />
        <Route path="/audit-logs" element={<Layout><AuditLogsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}