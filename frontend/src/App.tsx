import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import RegisterPage from './pages/RegisterPage';
import VerifyEmailPage from './pages/Verify-emailPage';
import StudentsPage from './pages/StudentsPage';
import LoginPage from './pages/LoginPage';
import RefreshPage from './pages/RefreshPage';
import CoursesPage from './pages/CoursesPage';
import EnrollmentsPage from './pages/EnrollmentsPage';

function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
  
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<RegisterPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/refresh" element={<RefreshPage />} />
        <Route path="/dashboard" element={
          <Layout>
            <StudentsPage />
          </Layout>
        } />
        <Route path="/courses" element={
          <Layout>
            <CoursesPage />
          </Layout>
        } />
        <Route path="/courses/:id" element={
          <Layout>
            <CoursesPage />
          </Layout>
        } />
        <Route path="/enrollments" element={
          <Layout>
            <EnrollmentsPage />
          </Layout>
        } />
      </Routes>
    </BrowserRouter>
  );
}

export default App;