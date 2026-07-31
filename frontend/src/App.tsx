import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import ApplicationsPage from './pages/ApplicationsPage';
import SubmitPage from './pages/SubmitPage';
import WithdrawPage from './pages/WithdrawPage';
import CreditCheckPage from './pages/Credit-checkPage';
import DocumentsPage from './pages/DocumentsPage';
import LoansPage from './pages/LoansPage';
import EmiSchedulePage from './pages/Emi-schedulePage';
import ForeclosurePage from './pages/ForeclosurePage';
import PaymentsPage from './pages/PaymentsPage';
import ReceiptPage from './pages/ReceiptPage';
import StatementPage from './pages/StatementPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/applications" replace />} />
        <Route path="/applications" element={<Layout><ApplicationsPage /></Layout>} />
        <Route path="/applications/new" element={<Layout><SubmitPage /></Layout>} />
        <Route path="/applications/:id" element={<Layout><WithdrawPage /></Layout>} />
        <Route path="/applications/:id/credit-check" element={<Layout><CreditCheckPage /></Layout>} />
        <Route path="/applications/:id/documents" element={<Layout><DocumentsPage /></Layout>} />
        <Route path="/loans" element={<Layout><LoansPage /></Layout>} />
        <Route path="/loans/:id" element={<Layout><EmiSchedulePage /></Layout>} />
        <Route path="/loans/:id/foreclosure" element={<Layout><ForeclosurePage /></Layout>} />
        <Route path="/loans/:id/payments" element={<Layout><PaymentsPage /></Layout>} />
        <Route path="/payments/:id/receipt" element={<Layout><ReceiptPage /></Layout>} />
        <Route path="/loans/:id/statement" element={<Layout><StatementPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;