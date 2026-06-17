import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import StudentsPage from './pages/StudentsPage';
import StudentDetailPage from './pages/StudentDetailPage';
import DocumentsPage from './pages/DocumentsPage';
import OrientationPage from './pages/Orientation-modulesPage';
import StudentProgressPage from './pages/Student-progressPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/students" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/students/:id" element={<Layout><StudentDetailPage /></Layout>} />
        <Route path="/documents" element={<Layout><DocumentsPage /></Layout>} />
        <Route path="/orientation" element={<Layout><OrientationPage /></Layout>} />
        <Route path="/progress" element={<Layout><StudentProgressPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;