import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import ProfilesPage from './pages/ProfilesPage';
import ProfileDetailPage from './pages/Validate-emailPage';
import BeneficiariesPage from './pages/BeneficiariesPage';
import SubmissionsPage from './pages/Workflow-submissionsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/profiles" replace />} />
        <Route path="/profiles" element={<Layout><ProfilesPage /></Layout>} />
        <Route path="/profiles/:id" element={<Layout><ProfileDetailPage /></Layout>} />
        <Route path="/beneficiaries" element={<Layout><BeneficiariesPage /></Layout>} />
        <Route path="/submissions" element={<Layout><SubmissionsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;