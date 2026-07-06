import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import UsersPage from './pages/UsersPage'
import DocumentsPage from './pages/DocumentsPage'
import CoursesPage from './pages/CoursesPage'
import EnrollmentsPage from './pages/EnrollmentsPage'
import PaymentsPage from './pages/PaymentsPage'

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={BASE}>
      <Routes>
        <Route path="/" element={<Navigate to="/users" />} />
        <Route path="/users" element={<Layout><UsersPage /></Layout>} />
        <Route path="/documents" element={<Layout><DocumentsPage /></Layout>} />
        <Route path="/courses" element={<Layout><CoursesPage /></Layout>} />
        <Route path="/enrollments" element={<Layout><EnrollmentsPage /></Layout>} />
        <Route path="/payments" element={<Layout><PaymentsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App