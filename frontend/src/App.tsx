import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import AppointmentRequestsPage from './pages/AppointmentRequestsPage';
import AppointmentRequestDetailPage from './pages/AppointmentRequestDetailPage';
import AppointmentsPage from './pages/AppointmentsPage';
import AppointmentDetailPage from './pages/AppointmentDetailPage';
import DoctorSchedulesPage from './pages/DoctorSchedulesPage';
import BookAppointmentPage from './pages/BookAppointmentPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/appointment-requests" element={<Layout><AppointmentRequestsPage /></Layout>} />
        <Route path="/appointment-requests/:id" element={<Layout><AppointmentRequestDetailPage /></Layout>} />
        <Route path="/appointments" element={<Layout><AppointmentsPage /></Layout>} />
        <Route path="/appointments/:id" element={<Layout><AppointmentDetailPage /></Layout>} />
        <Route path="/doctor-schedules" element={<Layout><DoctorSchedulesPage /></Layout>} />
        <Route path="/book-appointment" element={<Layout><BookAppointmentPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}