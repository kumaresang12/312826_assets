import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import StudentsPage from './pages/StudentsPage';
import AttendancePage from './pages/AttendancePage';
import DisputesPage from './pages/DisputesPage';
import NotificationsPage from './pages/NotificationsPage';
import PreferencesPage from './pages/PreferencesPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/students" />} />
          <Route path="/students" element={<StudentsPage />} />
          <Route path="/attendance" element={<AttendancePage />} />
          <Route path="/disputes" element={<DisputesPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/preferences/:student_id" element={<PreferencesPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;