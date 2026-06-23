import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import PatientsPage from './pages/PatientsPage';
import PatientDetailPage from './pages/PatientDetailPage';
import EncountersPage from './pages/EncountersPage';
import EncounterDetailPage from './pages/EncounterDetailPage';
import MedicationsPage from './pages/MedicationsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/patients" element={<Layout><PatientsPage /></Layout>} />
        <Route path="/patients/:id" element={<Layout><PatientDetailPage /></Layout>} />
        <Route path="/encounters" element={<Layout><EncountersPage /></Layout>} />
        <Route path="/encounters/:id" element={<Layout><EncounterDetailPage /></Layout>} />
        <Route path="/medications" element={<Layout><MedicationsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;