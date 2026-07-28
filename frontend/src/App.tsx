import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import EmployeesPage from './pages/EmployeesPage'
import LeaveRequestsPage from './pages/Leave-requestsPage'
import ApprovePage from './pages/ApprovePage'
import RejectPage from './pages/RejectPage'
import LeaveBalancesPage from './pages/Leave-balancesPage'
import LeaveTypesPage from './pages/Leave-typesPage'
import NotificationsPage from './pages/NotificationsPage'
import MarkReadPage from './pages/Mark-readPage'

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/employees" element={<EmployeesPage />} />
          <Route path="/employees/:id" element={<EmployeesPage />} />
          <Route path="/requests" element={<LeaveRequestsPage />} />
          <Route path="/requests/:id" element={<LeaveRequestsPage />} />
          <Route path="/approvals" element={<ApprovePage />} />
          <Route path="/reject" element={<RejectPage />} />
          <Route path="/balances" element={<LeaveBalancesPage />} />
          <Route path="/balances/:id" element={<LeaveBalancesPage />} />
          <Route path="/leave-types" element={<LeaveTypesPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/notifications/:id" element={<MarkReadPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App