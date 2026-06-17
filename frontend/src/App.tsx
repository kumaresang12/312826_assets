import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import BedsPage from './pages/BedsPage';
import PatientsPage from './pages/PatientsPage';
import PatientDetailPage from './pages/PatientDetailPage';
import MedicationAdministrationsPage from './pages/Medication-administrationsPage';
import NurseRoundsPage from './pages/Nurse-roundsPage';
import DischargePlansPage from './pages/Discharge-plansPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/beds" element={<Layout><BedsPage /></Layout>} />
        <Route path="/patients" element={<Layout><PatientsPage /></Layout>} />
        <Route path="/patients/:id" element={<Layout><PatientDetailPage /></Layout>} />
        <Route path="/medications" element={<Layout><MedicationAdministrationsPage /></Layout>} />
        <Route path="/rounds" element={<Layout><NurseRoundsPage /></Layout>} />
        <Route path="/discharge-planning" element={<Layout><DischargePlansPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;