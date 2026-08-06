import { Routes, Route, Navigate } from 'react-router-dom';
import {
  CustomerDashboardPage,
  ApplicationListPage,
  ApplicationDetailPage,
  LoanApplicationPage,
  OfficerDashboardPage,
  ApplicationQueuePage,
  ApplicationReviewPage,
} from './pages';

function App() {
  return (
    <Routes>
      {/* Customer Portal Routes */}
      <Route path="/" element={<CustomerDashboardPage />} />
      <Route path="/applications" element={<ApplicationListPage />} />
      <Route path="/applications/:id" element={<ApplicationDetailPage />} />
      <Route path="/apply" element={<LoanApplicationPage />} />
      <Route path="/loans" element={<ApplicationListPage />} />

      {/* Loan Officer Portal Routes */}
      <Route path="/officer" element={<OfficerDashboardPage />} />
      <Route path="/officer/queue" element={<ApplicationQueuePage />} />
      <Route path="/officer/applications/:id" element={<ApplicationReviewPage />} />
      <Route path="/officer/approved" element={<ApplicationQueuePage />} />
      <Route path="/officer/rejected" element={<ApplicationQueuePage />} />
      <Route path="/officer/pending" element={<ApplicationQueuePage />} />

      {/* Settings placeholder */}
      <Route path="/settings" element={<CustomerDashboardPage />} />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
