import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import CustomersPage from './pages/CustomersPage'
import KycPage from './pages/KycPage'
import VerifyPage from './pages/VerifyPage'
import LoanApplicationsPage from './pages/Loan-applicationsPage'
import SubmitPage from './pages/SubmitPage'
import DocumentsPage from './pages/DocumentsPage'
import RiskAssessmentsPage from './pages/Risk-assessmentsPage'
import CreditCheckPage from './pages/Credit-checkPage'
import FraudCheckPage from './pages/Fraud-checkPage'
import ApprovalsPage from './pages/ApprovalsPage'
import DecidePage from './pages/DecidePage'
import EscalatePage from './pages/EscalatePage'
import AssignPage from './pages/AssignPage'
import DisbursementsPage from './pages/DisbursementsPage'
import ProcessPage from './pages/ProcessPage'
import ReversePage from './pages/ReversePage'
import VerifyAccountPage from './pages/Verify-accountPage'
import EmiSchedulesPage from './pages/Emi-schedulesPage'
import InstallmentsPage from './pages/InstallmentsPage'
import CalculatePage from './pages/CalculatePage'
import PaymentsPage from './pages/PaymentsPage'
import ReceiptPage from './pages/ReceiptPage'
import LoansPage from './pages/LoansPage'
import StatementPage from './pages/StatementPage'
import ForeclosureQuotePage from './pages/Foreclosure-quotePage'
import AuditLogsPage from './pages/Audit-logsPage'
import ApplicationsTrendPage from './pages/Applications-trendPage'
import RiskDistributionPage from './pages/Risk-distributionPage'
import NotificationsPage from './pages/NotificationsPage'
import MarkReadPage from './pages/Mark-readPage'
import UsersPage from './pages/UsersPage'
import DisbursementSummaryPage from './pages/Disbursement-summaryPage'
import CollectionSummaryPage from './pages/Collection-summaryPage'
import DelinquencyPage from './pages/DelinquencyPage'
import PortfolioSummaryPage from './pages/Portfolio-summaryPage'
const basename = import.meta.env.BASE_URL.replace(/\/$/, '')
export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/customers" element={<Layout><CustomersPage /></Layout>} />
        <Route path="/customers/:id/kyc" element={<Layout><KycPage /></Layout>} />
        <Route path="/customers/:id/kyc/verify" element={<Layout><VerifyPage /></Layout>} />
        <Route path="/applications" element={<Layout><LoanApplicationsPage /></Layout>} />
        <Route path="/applications/new" element={<Layout><SubmitPage /></Layout>} />
        <Route path="/applications/:id" element={<Layout><DocumentsPage /></Layout>} />
        <Route path="/risk-assessments" element={<Layout><RiskAssessmentsPage /></Layout>} />
        <Route path="/risk-assessments/:id" element={<Layout><CreditCheckPage /></Layout>} />
        <Route path="/risk-assessments/:id/fraud" element={<Layout><FraudCheckPage /></Layout>} />
        <Route path="/approvals" element={<Layout><ApprovalsPage /></Layout>} />
        <Route path="/approvals/:id" element={<Layout><DecidePage /></Layout>} />
        <Route path="/approvals/:id/escalate" element={<Layout><EscalatePage /></Layout>} />
        <Route path="/approvals/:id/assign" element={<Layout><AssignPage /></Layout>} />
        <Route path="/disbursements" element={<Layout><DisbursementsPage /></Layout>} />
        <Route path="/disbursements/:id" element={<Layout><ProcessPage /></Layout>} />
        <Route path="/disbursements/:id/reverse" element={<Layout><ReversePage /></Layout>} />
        <Route path="/disbursements/:id/verify" element={<Layout><VerifyAccountPage /></Layout>} />
        <Route path="/emi-schedules" element={<Layout><EmiSchedulesPage /></Layout>} />
        <Route path="/emi-schedules/:id" element={<Layout><InstallmentsPage /></Layout>} />
        <Route path="/emi-schedules/:id/calculate" element={<Layout><CalculatePage /></Layout>} />
        <Route path="/payments" element={<Layout><PaymentsPage /></Layout>} />
        <Route path="/payments/:id" element={<Layout><ReceiptPage /></Layout>} />
        <Route path="/loans" element={<Layout><LoansPage /></Layout>} />
        <Route path="/loans/:id" element={<Layout><StatementPage /></Layout>} />
        <Route path="/loans/:id/foreclosure" element={<Layout><ForeclosureQuotePage /></Layout>} />
        <Route path="/audit-logs" element={<Layout><AuditLogsPage /></Layout>} />
        <Route path="/reports/trend" element={<Layout><ApplicationsTrendPage /></Layout>} />
        <Route path="/reports/risk" element={<Layout><RiskDistributionPage /></Layout>} />
        <Route path="/notifications" element={<Layout><NotificationsPage /></Layout>} />
        <Route path="/notifications/:id" element={<Layout><MarkReadPage /></Layout>} />
        <Route path="/users" element={<Layout><UsersPage /></Layout>} />
        <Route path="/reports/disbursement" element={<Layout><DisbursementSummaryPage /></Layout>} />
        <Route path="/reports/collection" element={<Layout><CollectionSummaryPage /></Layout>} />
        <Route path="/reports/delinquency" element={<Layout><DelinquencyPage /></Layout>} />
        <Route path="/reports/portfolio" element={<Layout><PortfolioSummaryPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}