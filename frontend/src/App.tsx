import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import ClassesPage from './pages/ClassesPage'
import SessionsPage from './pages/SessionsPage'
import AttendancePage from './pages/AttendancePage'
import AppealsPage from './pages/AppealsPage'
import UsersPage from './pages/UsersPage'
import { BASE } from './api-client'

function App() {
  const basename = BASE

  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<Navigate to="/classes" />} />
        <Route element={<Layout><div /></Layout>}>
          <Route path="/classes" element={<ClassesPage />} />
          <Route path="/sessions" element={<SessionsPage />} />
          <Route path="/attendance" element={<AttendancePage />} />
          <Route path="/appeals" element={<AppealsPage />} />
          <Route path="/users" element={<UsersPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App