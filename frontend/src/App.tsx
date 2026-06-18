import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import ApplicationsPage from './pages/ApplicationsPage';
import SubmitPage from './pages/SubmitPage';
import VerifyPage from './pages/VerifyPage';
import DecisionPage from './pages/DecisionPage';
import DocumentsPage from './pages/DocumentsPage';
import OffersPage from './pages/OffersPage';
import AcceptPage from './pages/AcceptPage';
import DeclinePage from './pages/DeclinePage';
import DisbursementsPage from './pages/DisbursementsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/applications" element={<Layout><ApplicationsPage /></Layout>} />
        <Route path="/applications/:id" element={<Layout><SubmitPage /></Layout>} />
        <Route path="/applications/:id/verify" element={<Layout><VerifyPage /></Layout>} />
        <Route path="/applications/:id/decision" element={<Layout><DecisionPage /></Layout>} />
        <Route path="/applications/:id/documents" element={<Layout><DocumentsPage /></Layout>} />
        <Route path="/offers" element={<Layout><OffersPage /></Layout>} />
        <Route path="/offers/:id" element={<Layout><AcceptPage /></Layout>} />
        <Route path="/offers/:id/decline" element={<Layout><DeclinePage /></Layout>} />
        <Route path="/disbursements" element={<Layout><DisbursementsPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}