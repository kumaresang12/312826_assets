import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import StudentsPage from './pages/StudentsPage'
import CompaniesPage from './pages/CompaniesPage'
import JobsPage from './pages/JobsPage'
import ApplicationsPage from './pages/ApplicationsPage'
import InterviewsPage from './pages/InterviewsPage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/students" />} />
        <Route path="/students" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/companies" element={<Layout><CompaniesPage /></Layout>} />
        <Route path="/jobs" element={<Layout><JobsPage /></Layout>} />
        <Route path="/applications" element={<Layout><ApplicationsPage /></Layout>} />
        <Route path="/interviews" element={<Layout><InterviewsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}