import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/SummaryPage';
import AccountsPage from './pages/AccountsPage';
import AccountDetailPage from './pages/TransactionsPage';
import TransfersPage from './pages/TransfersPage';
import BeneficiariesPage from './pages/BeneficiariesPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/accounts" element={<Layout><AccountsPage /></Layout>} />
        <Route path="/accounts/:id" element={<Layout><AccountDetailPage /></Layout>} />
        <Route path="/transfers" element={<Layout><TransfersPage /></Layout>} />
        <Route path="/beneficiaries" element={<Layout><BeneficiariesPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;