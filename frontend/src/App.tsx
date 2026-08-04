import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import LeaveRequestsPage from './pages/Leave-requestsPage'
import LeaveBalancesPage from './pages/Leave-balancesPage'
import LeaveTypesPage from './pages/Leave-typesPage'
import ApprovalsPage from './pages/ApprovalsPage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/requests" />} />
          <Route path="/requests" element={<LeaveRequestsPage />} />
          <Route path="/balances" element={<LeaveBalancesPage />} />
          <Route path="/approvals" element={<ApprovalsPage />} />
          <Route path="/admin/leave-types" element={<LeaveTypesPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App