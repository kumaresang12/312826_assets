import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import ApplicationsPage from './pages/ApplicationsPage'
import CreditReportsPage from './pages/Credit-reportsPage'
import DocumentsPage from './pages/DocumentsPage'
import PaymentsPage from './pages/PaymentsPage'
import AutopayPage from './pages/AutopayPage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/applications" />} />
          <Route path="/applications" element={<ApplicationsPage />} />
          <Route path="/credit-reports" element={<CreditReportsPage />} />
          <Route path="/documents" element={<DocumentsPage />} />
          <Route path="/payments" element={<PaymentsPage />} />
          <Route path="/autopay" element={<AutopayPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App