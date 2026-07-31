import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import RegisterPage from './pages/RegisterPage';
import VerifyPage from './pages/VerifyPage';
import ResendVerificationPage from './pages/Resend-verificationPage';
import StudentsPage from './pages/StudentsPage';
import ProgramsPage from './pages/ProgramsPage';
import EnrollmentsPage from './pages/EnrollmentsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/students" replace />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/verify" element={<VerifyPage />} />
        <Route path="/resend-verification" element={<ResendVerificationPage />} />
        <Route path="/students" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/programs" element={<Layout><ProgramsPage /></Layout>} />
        <Route path="/enrollments" element={<Layout><EnrollmentsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;