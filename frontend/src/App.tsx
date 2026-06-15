import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import StudentsPage from './pages/StudentsPage';
import ImportPage from './pages/ImportPage';
import HistoryPage from './pages/HistoryPage';
import DepartmentsPage from './pages/DepartmentsPage';
import ProgramsPage from './pages/ProgramsPage';
import CoursesPage from './pages/CoursesPage';
import TermsPage from './pages/TermsPage';
import CourseSectionsPage from './pages/Course-sectionsPage';
import RosterPage from './pages/RosterPage';
import EnrollmentsPage from './pages/EnrollmentsPage';
import BulkPage from './pages/BulkPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/students" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/students/import" element={<Layout><ImportPage /></Layout>} />
        <Route path="/students/:studentId/history" element={<Layout><HistoryPage /></Layout>} />
        <Route path="/departments" element={<Layout><DepartmentsPage /></Layout>} />
        <Route path="/programs" element={<Layout><ProgramsPage /></Layout>} />
        <Route path="/courses" element={<Layout><CoursesPage /></Layout>} />
        <Route path="/terms" element={<Layout><TermsPage /></Layout>} />
        <Route path="/course-sections" element={<Layout><CourseSectionsPage /></Layout>} />
        <Route path="/course-sections/:sectionId/roster" element={<Layout><RosterPage /></Layout>} />
        <Route path="/enrollments" element={<Layout><EnrollmentsPage /></Layout>} />
        <Route path="/enrollments/bulk" element={<Layout><BulkPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;