import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import UploadBatchesPage from './pages/Upload-batchesPage';
import UploadBatchDetailPage from './pages/ReprocessPage';
import StudentsPage from './pages/StudentsPage';
import StudentDetailPage from './pages/ApprovePage';
import ProgramsPage from './pages/ProgramsPage';
import EnrollmentTermsPage from './pages/Enrollment-termsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/uploads" element={<Layout><UploadBatchesPage /></Layout>} />
        <Route path="/uploads/:id" element={<Layout><UploadBatchDetailPage /></Layout>} />
        <Route path="/students" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/students/:id" element={<Layout><StudentDetailPage /></Layout>} />
        <Route path="/programs" element={<Layout><ProgramsPage /></Layout>} />
        <Route path="/enrollment-terms" element={<Layout><EnrollmentTermsPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;