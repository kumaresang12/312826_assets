import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import BedsPage from './pages/BedsPage';
import PatientsPage from './pages/PatientsPage';
import MedicationsPage from './pages/MedicationsPage';
import RoundsPage from './pages/RoundsPage';
import DischargesPage from './pages/DischargesPage';
import PatientDetailPage from './pages/PatientDetailPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/beds" element={<Layout><BedsPage /></Layout>} />
        <Route path="/patients" element={<Layout><PatientsPage /></Layout>} />
        <Route path="/patients/:id" element={<Layout><PatientDetailPage /></Layout>} />
        <Route path="/medications" element={<Layout><MedicationsPage /></Layout>} />
        <Route path="/rounds" element={<Layout><RoundsPage /></Layout>} />
        <Route path="/discharges" element={<Layout><DischargesPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;