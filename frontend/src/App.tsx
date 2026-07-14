import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import PatientsPage from './pages/PatientsPage';
import VerifyPage from './pages/VerifyPage';
import AdmissionsPage from './pages/AdmissionsPage';
import ClinicalAssessmentsPage from './pages/ClinicalAssessmentsPage';
import DischargePlansPage from './pages/DischargePlansPage';
import { BASE } from './api-client';

const basename = BASE;

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/patients" />} />
        <Route path="/patients" element={<Layout><PatientsPage /></Layout>} />
        <Route path="/verify" element={<Layout><VerifyPage /></Layout>} />
        <Route path="/admissions" element={<Layout><AdmissionsPage /></Layout>} />
        <Route path="/clinical-assessments" element={<Layout><ClinicalAssessmentsPage /></Layout>} />
        <Route path="/discharge-plans" element={<Layout><DischargePlansPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;