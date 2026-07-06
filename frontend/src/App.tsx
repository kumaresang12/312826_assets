import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import EmployeesPage from './pages/EmployeesPage'
import BalancePage from './pages/BalancePage'
import LeaveRequestsPage from './pages/Leave-requestsPage'
import ApprovePage from './pages/ApprovePage'
import RejectPage from './pages/RejectPage'
import CalendarPage from './pages/CalendarPage'
import ApprovalsPage from './pages/ApprovalsPage'
import BlackoutDatesPage from './pages/Blackout-datesPage'

export default function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')
  
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/employees" />} />
        <Route path="/employees" element={<Layout><EmployeesPage /></Layout>} />
        <Route path="/employees/:id" element={<Layout><BalancePage /></Layout>} />
        <Route path="/requests" element={<Layout><LeaveRequestsPage /></Layout>} />
        <Route path="/requests/:id" element={<Layout><ApprovePage /></Layout>} />
        <Route path="/requests/:id/reject" element={<Layout><RejectPage /></Layout>} />
        <Route path="/calendar" element={<Layout><CalendarPage /></Layout>} />
        <Route path="/approvals" element={<Layout><ApprovalsPage /></Layout>} />
        <Route path="/blackouts" element={<Layout><BlackoutDatesPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}