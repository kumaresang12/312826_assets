import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import LeadsPage from './pages/LeadsPage';
import LeadDetailPage from './pages/Recalculate-scorePage';
import CampaignsPage from './pages/CampaignsPage';
import CampaignDetailPage from './pages/EnrollPage';
import EmailTemplatesPage from './pages/Email-templatesPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/leads" element={<Layout><LeadsPage /></Layout>} />
        <Route path="/leads/:id" element={<Layout><LeadDetailPage /></Layout>} />
        <Route path="/campaigns" element={<Layout><CampaignsPage /></Layout>} />
        <Route path="/campaigns/:id" element={<Layout><CampaignDetailPage /></Layout>} />
        <Route path="/templates" element={<Layout><EmailTemplatesPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;