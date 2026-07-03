import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import StudentsPage from './pages/StudentsPage'
import ProgressPage from './pages/ProgressPage'
import DocumentsPage from './pages/DocumentsPage'
import ApplicationsPage from './pages/ApplicationsPage'
import AppointmentsPage from './pages/AppointmentsPage'
import AdvisorsPage from './pages/AdvisorsPage'
import AdviseesPage from './pages/AdviseesPage'
import PaymentsPage from './pages/PaymentsPage'

export default function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')
  
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/students" element={<StudentsPage />} />
          <Route path="/students/:id" element={<ProgressPage />} />
          <Route path="/documents" element={<DocumentsPage />} />
          <Route path="/housing" element={<ApplicationsPage />} />
          <Route path="/appointments" element={<AppointmentsPage />} />
          <Route path="/advisors" element={<AdvisorsPage />} />
          <Route path="/advisors/:id/advisees" element={<AdviseesPage />} />
          <Route path="/payments" element={<PaymentsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}