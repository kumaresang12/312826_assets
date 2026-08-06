import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import WorkersPage from './pages/WorkersPage';
import WorkerDetailPage from './pages/WorkerDetailPage';
import DocumentsPage from './pages/DocumentsPage';
import EquipmentRequestsPage from './pages/Equipment-requestsPage';
import OrientationTasksPage from './pages/Orientation-tasksPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/workers" element={<Layout><WorkersPage /></Layout>} />
        <Route path="/workers/:id" element={<Layout><WorkerDetailPage /></Layout>} />
        <Route path="/documents" element={<Layout><DocumentsPage /></Layout>} />
        <Route path="/equipment" element={<Layout><EquipmentRequestsPage /></Layout>} />
        <Route path="/orientation" element={<Layout><OrientationTasksPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;