import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import RegisterPage from './pages/RegisterPage'
import AuthorizePage from './pages/AuthorizePage'
import CallbackPage from './pages/CallbackPage'
import VerifyEmailPage from './pages/Verify-emailPage'
import UsersPage from './pages/UsersPage'
import ProgressPage from './pages/ProgressPage'
import StagePage from './pages/StagePage'
import CompletePage from './pages/CompletePage'
import CoursesPage from './pages/CoursesPage'
import EnrollmentsPage from './pages/EnrollmentsPage'

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  const basename = BASE

  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/courses" />} />
        <Route path="/auth/register" element={<RegisterPage />} />
        <Route path="/auth/oauth/:provider/authorize" element={<AuthorizePage />} />
        <Route path="/auth/oauth/:provider/callback" element={<CallbackPage />} />
        <Route path="/auth/verify-email" element={<VerifyEmailPage />} />
        <Route path="/*" element={
          <Layout>
            <Routes>
              <Route path="/users/:id" element={<UsersPage />} />
              <Route path="/onboarding/progress" element={<ProgressPage />} />
              <Route path="/onboarding/stage/:stage" element={<StagePage />} />
              <Route path="/onboarding/complete" element={<CompletePage />} />
              <Route path="/courses" element={<CoursesPage />} />
              <Route path="/courses/:id" element={<CoursesPage />} />
              <Route path="/enrollments" element={<EnrollmentsPage />} />
              <Route path="/enrollments/:id" element={<EnrollmentsPage />} />
            </Routes>
          </Layout>
        } />
      </Routes>
    </BrowserRouter>
  )
}

export default App