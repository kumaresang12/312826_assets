import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import StudentsPage from './pages/StudentsPage';
import StudentDetailPage from './pages/StudentDetailPage';
import ValidationErrorsPage from './pages/ValidationErrorsPage';
import ExportBatchesPage from './pages/ExportBatchesPage';
import ExportBatchDetailPage from './pages/ExportBatchDetailPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/students" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/students/:id" element={<Layout><StudentDetailPage /></Layout>} />
        <Route path="/validation-errors" element={<Layout><ValidationErrorsPage /></Layout>} />
        <Route path="/export-batches" element={<Layout><ExportBatchesPage /></Layout>} />
        <Route path="/export-batches/:id" element={<Layout><ExportBatchDetailPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;