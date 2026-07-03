import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import CustomersPage from './pages/CustomersPage'
import LoanApplicationsPage from './pages/Loan-applicationsPage'
import LoansPage from './pages/LoansPage'
import PaymentsPage from './pages/PaymentsPage'

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')

export default function App() {
  const basename = BASE

  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/customers" />} />
          <Route path="/customers" element={<CustomersPage />} />
          <Route path="/applications" element={<LoanApplicationsPage />} />
          <Route path="/loans" element={<LoansPage />} />
          <Route path="/payments" element={<PaymentsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}