import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import ClaimsPage from './pages/ClaimsPage';
import ClaimDetailPage from './pages/ClaimDetailPage';
import PolicyholdersPage from './pages/PolicyholdersPage';
import AssessmentsPage from './pages/AssessmentsPage';
import SettlementsPage from './pages/SettlementsPage';
import DocumentsPage from './pages/DocumentsPage';
import UsersPage from './pages/UsersPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/claims" element={<Layout><ClaimsPage /></Layout>} />
        <Route path="/claims/:id" element={<Layout><ClaimDetailPage /></Layout>} />
        <Route path="/assessments" element={<Layout><AssessmentsPage /></Layout>} />
        <Route path="/settlements" element={<Layout><SettlementsPage /></Layout>} />
        <Route path="/policyholders" element={<Layout><PolicyholdersPage /></Layout>} />
        <Route path="/documents" element={<Layout><DocumentsPage /></Layout>} />
        <Route path="/users" element={<Layout><UsersPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;