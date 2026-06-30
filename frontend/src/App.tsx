import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import InitiatePage from './pages/InitiatePage';
import VerifyEmailPage from './pages/Verify-emailPage';
import PersonalInfoPage from './pages/Personal-infoPage';
import EducationPage from './pages/EducationPage';
import ProgramInterestPage from './pages/Program-interestPage';
import SubmitPage from './pages/SubmitPage';
import RegistrationsPage from './pages/RegistrationsPage';
import ProgramsPage from './pages/ProgramsPage';
import StudentsPage from './pages/StudentsPage';
import RetryPushPage from './pages/Retry-pushPage';
import FailedSubmissionsPage from './pages/Failed-submissionsPage';
import ExportPage from './pages/ExportPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/register" replace />} />
        <Route path="/register" element={<InitiatePage />} />
        <Route path="/register/verify" element={<VerifyEmailPage />} />
        <Route path="/register/personal-info" element={<PersonalInfoPage />} />
        <Route path="/register/education" element={<EducationPage />} />
        <Route path="/register/program-interest" element={<ProgramInterestPage />} />
        <Route path="/register/submit" element={<SubmitPage />} />
        <Route path="/register/success" element={<RegistrationsPage />} />
        <Route path="/admin" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/admin/students" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/admin/students/:id" element={<Layout><RetryPushPage /></Layout>} />
        <Route path="/admin/programs" element={<Layout><ProgramsPage /></Layout>} />
        <Route path="/admin/failed-submissions" element={<Layout><FailedSubmissionsPage /></Layout>} />
        <Route path="/admin/export" element={<Layout><ExportPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;