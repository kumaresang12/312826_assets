import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import ClaimsPage from './pages/ClaimsPage';
import ClaimDetailPage from './pages/ClaimDetailPage';
import PoliciesPage from './pages/PoliciesPage';
import PolicyDetailPage from './pages/PolicyDetailPage';
import AuditLogsPage from './pages/AuditLogsPage';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  const basename = BASE;

  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/claims" />} />
        <Route path="/claims" element={<Layout><ClaimsPage /></Layout>} />
        <Route path="/claims/:id" element={<Layout><ClaimDetailPage /></Layout>} />
        <Route path="/policies" element={<Layout><PoliciesPage /></Layout>} />
        <Route path="/policies/:id" element={<Layout><PolicyDetailPage /></Layout>} />
        <Route path="/audit" element={<Layout><AuditLogsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;