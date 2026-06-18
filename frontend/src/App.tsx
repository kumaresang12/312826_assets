import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import ApplicationsPage from './pages/ApplicationsPage';
import VerifyPage from './pages/VerifyPage';
import DecisionPage from './pages/DecisionPage';
import OfferPage from './pages/OfferPage';
import OffersPage from './pages/OffersPage';
import AcceptPage from './pages/AcceptPage';
import DisbursementsPage from './pages/DisbursementsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/applications" element={<Layout><ApplicationsPage /></Layout>} />
        <Route path="/applications/:id" element={<Layout><VerifyPage /></Layout>} />
        <Route path="/applications/:id/decision" element={<Layout><DecisionPage /></Layout>} />
        <Route path="/applications/:id/offer" element={<Layout><OfferPage /></Layout>} />
        <Route path="/offers" element={<Layout><OffersPage /></Layout>} />
        <Route path="/offers/:id" element={<Layout><AcceptPage /></Layout>} />
        <Route path="/disbursements" element={<Layout><DisbursementsPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;