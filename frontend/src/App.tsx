import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import WorkOrdersPage from './pages/Work-ordersPage';
import WorkOrderDetailPage from './pages/StartPage';
import QualityChecksPage from './pages/Quality-checksPage';
import MaterialIssuesPage from './pages/Material-issuesPage';
import DefectCodesPage from './pages/Defect-codesPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/work-orders" element={<Layout><WorkOrdersPage /></Layout>} />
        <Route path="/work-orders/:id" element={<Layout><WorkOrderDetailPage /></Layout>} />
        <Route path="/quality" element={<Layout><QualityChecksPage /></Layout>} />
        <Route path="/materials" element={<Layout><MaterialIssuesPage /></Layout>} />
        <Route path="/defect-codes" element={<Layout><DefectCodesPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;