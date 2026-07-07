import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import LeaveRequestsPage from './pages/LeaveRequestsPage'
import LeaveRequestDetailPage from './pages/LeaveRequestDetailPage'
import EmployeesPage from './pages/EmployeesPage'
import EmployeeDetailPage from './pages/EmployeeDetailPage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/leave-requests" element={<LeaveRequestsPage />} />
          <Route path="/leave-requests/:id" element={<LeaveRequestDetailPage />} />
          <Route path="/employees" element={<EmployeesPage />} />
          <Route path="/employees/:id" element={<EmployeeDetailPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App