import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import StudentsPage from './pages/StudentsPage'
import ClassesPage from './pages/ClassesPage'
import AttendancePage from './pages/AttendancePage'
import BulkPage from './pages/BulkPage'
import DailyPage from './pages/DailyPage'
import StudentPage from './pages/StudentPage'
import MePage from './pages/MePage'

export default function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')
  
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<Layout><DailyPage /></Layout>} />
        <Route path="/students" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/students/:id" element={<Layout><StudentPage /></Layout>} />
        <Route path="/classes" element={<Layout><ClassesPage /></Layout>} />
        <Route path="/attendance" element={<Layout><AttendancePage /></Layout>} />
        <Route path="/attendance/bulk" element={<Layout><BulkPage /></Layout>} />
        <Route path="/me" element={<Layout><MePage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}