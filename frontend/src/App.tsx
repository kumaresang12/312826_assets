import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import WorkOrdersPage from './pages/Work-ordersPage';
import WorkOrderDetailPage from './pages/Start-testPage';
import TestResultsPage from './pages/Test-resultsPage';
import InspectionsPage from './pages/InspectionsPage';
import InspectionDetailPage from './pages/CompletePage';
import DefectsPage from './pages/DefectsPage';
import SerialNumbersPage from './pages/Serial-numbersPage';
import PackVerificationsPage from './pages/Pack-verificationsPage';
import DefectCodesPage from './pages/Defect-codesPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/work-orders" element={<Layout><WorkOrdersPage /></Layout>} />
        <Route path="/work-orders/:id" element={<Layout><WorkOrderDetailPage /></Layout>} />
        <Route path="/test-results" element={<Layout><TestResultsPage /></Layout>} />
        <Route path="/inspections" element={<Layout><InspectionsPage /></Layout>} />
        <Route path="/inspections/:id" element={<Layout><InspectionDetailPage /></Layout>} />
        <Route path="/defects" element={<Layout><DefectsPage /></Layout>} />
        <Route path="/serial-numbers" element={<Layout><SerialNumbersPage /></Layout>} />
        <Route path="/pack" element={<Layout><PackVerificationsPage /></Layout>} />
        <Route path="/admin/defect-codes" element={<Layout><DefectCodesPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}