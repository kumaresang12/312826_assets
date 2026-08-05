import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import PartnersPage from './pages/PartnersPage';
import CustomersPage from './pages/CustomersPage';
import OnboardPage from './pages/OnboardPage';
import WebhooksPage from './pages/WebhooksPage';
import TestPage from './pages/TestPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/partners" element={<Layout><PartnersPage /></Layout>} />
        <Route path="/partners/:id" element={<Layout><TestPage entity="partner" /></Layout>} />
        <Route path="/customers" element={<Layout><CustomersPage /></Layout>} />
        <Route path="/customers/:id" element={<Layout><TestPage entity="customer" /></Layout>} />
        <Route path="/onboard" element={<Layout><OnboardPage /></Layout>} />
        <Route path="/webhooks" element={<Layout><WebhooksPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;