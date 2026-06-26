import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import StudentsPage from './pages/StudentsPage'
import ProgramsPage from './pages/ProgramsPage'
import CoursesPage from './pages/CoursesPage'
import RegistrationsPage from './pages/RegistrationsPage'
import DocumentsPage from './pages/DocumentsPage'
import { BASE } from './api-client'

function App() {
  const basename = BASE

  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/students" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/programs" element={<Layout><ProgramsPage /></Layout>} />
        <Route path="/courses" element={<Layout><CoursesPage /></Layout>} />
        <Route path="/registrations" element={<Layout><RegistrationsPage /></Layout>} />
        <Route path="/documents" element={<Layout><DocumentsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App