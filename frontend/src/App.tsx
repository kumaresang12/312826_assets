import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import LoginPage from './pages/LoginPage'
import ClassesPage from './pages/ClassesPage'
import StudentsPage from './pages/StudentsPage'
import AttendancePage from './pages/AttendancePage'
import AttendanceSummaryPage from './pages/Attendance-summaryPage'
import UsersPage from './pages/UsersPage'

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  const isAuthenticated = !!localStorage.getItem('token')

  if (!isAuthenticated) {
    return <LoginPage />
  }

  return (
    <BrowserRouter basename={BASE}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/classes" element={<ClassesPage />} />
          <Route path="/students" element={<StudentsPage />} />
          <Route path="/attendance" element={<AttendancePage />} />
          <Route path="/reports" element={<AttendanceSummaryPage />} />
          <Route path="/users" element={<UsersPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App