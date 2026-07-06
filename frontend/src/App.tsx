import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import LeaveRequestsPage from './pages/LeaveRequestsPage'
import LeaveBalancesPage from './pages/LeaveBalancesPage'
import EmployeesPage from './pages/EmployeesPage'
import './App.css'

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<LeaveBalancesPage />} />
          <Route path="/leave-requests" element={<LeaveRequestsPage />} />
          <Route path="/employees" element={<EmployeesPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App