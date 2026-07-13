import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import RegisterPage from './pages/RegisterPage'
import LoginPage from './pages/LoginPage'
import MePage from './pages/MePage'
import EmployeesPage from './pages/EmployeesPage'
import ExportPage from './pages/ExportPage'
import DepartmentsPage from './pages/DepartmentsPage'
import RolesPage from './pages/RolesPage'
import AuditLogsPage from './pages/Audit-logsPage'

function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')
  
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/employees" />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/employees" element={<Layout><EmployeesPage /></Layout>} />
        <Route path="/export" element={<Layout><ExportPage /></Layout>} />
        <Route path="/departments" element={<Layout><DepartmentsPage /></Layout>} />
        <Route path="/roles" element={<Layout><RolesPage /></Layout>} />
        <Route path="/audit-logs" element={<Layout><AuditLogsPage /></Layout>} />
        <Route path="/me" element={<Layout><MePage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App