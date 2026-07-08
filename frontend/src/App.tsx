import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import StudentsPage from './pages/StudentsPage';
import ClassesPage from './pages/ClassesPage';
import RosterPage from './pages/RosterPage';
import AttendancePage from './pages/AttendancePage';
import CheckInPage from './pages/Check-inPage';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={BASE}>
      <Routes>
        <Route path="/" element={<Navigate to="/students" replace />} />
        <Route path="/students" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/classes" element={<Layout><ClassesPage /></Layout>} />
        <Route path="/classes/:id/roster" element={<Layout><RosterPage /></Layout>} />
        <Route path="/attendance" element={<Layout><AttendancePage /></Layout>} />
        <Route path="/check-in" element={<Layout><CheckInPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;