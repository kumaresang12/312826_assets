import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import RegisterPage from './pages/RegisterPage'
import LoginPage from './pages/LoginPage'
import ProfilePage from './pages/ProfilePage'
import StudentsPage from './pages/StudentsPage'
import { BASE } from './api-client'

const basename = BASE;

export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<Navigate to="/profile" />} />
        <Route path="/*" element={
          <Layout>
            <Routes>
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/students" element={<StudentsPage />} />
            </Routes>
          </Layout>
        } />
      </Routes>
    </BrowserRouter>
  )
}