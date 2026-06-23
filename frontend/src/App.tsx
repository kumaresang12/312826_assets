import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import PatientsPage from './pages/PatientsPage';
import SummaryPage from './pages/SummaryPage';
import ConsultationsPage from './pages/ConsultationsPage';
import VitalsPage from './pages/VitalsPage';
import PrescriptionsPage from './pages/PrescriptionsPage';
import MedicationsPage from './pages/MedicationsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/patients" element={<Layout><PatientsPage /></Layout>} />
        <Route path="/patients/:id" element={<Layout><SummaryPage /></Layout>} />
        <Route path="/consultations" element={<Layout><ConsultationsPage /></Layout>} />
        <Route path="/consultations/:id" element={<Layout><VitalsPage /></Layout>} />
        <Route path="/prescriptions" element={<Layout><PrescriptionsPage /></Layout>} />
        <Route path="/medications" element={<Layout><MedicationsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;