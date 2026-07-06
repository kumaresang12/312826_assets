import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import CustomersPage from './pages/CustomersPage'
import LoanApplicationsPage from './pages/Loan-applicationsPage'
import LoansPage from './pages/LoansPage'
import PaymentsPage from './pages/PaymentsPage'

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')

export default function App() {
  return (
    <BrowserRouter basename={BASE}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/customers" element={<Layout><CustomersPage /></Layout>} />
        <Route path="/applications" element={<Layout><LoanApplicationsPage /></Layout>} />
        <Route path="/loans" element={<Layout><LoansPage /></Layout>} />
        <Route path="/payments" element={<Layout><PaymentsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}