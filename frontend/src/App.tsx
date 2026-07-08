import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import CustomersPage from './pages/CustomersPage'
import LoanApplicationsPage from './pages/LoanApplicationsPage'
import DocumentsPage from './pages/DocumentsPage'
import SupportTicketsPage from './pages/SupportTicketsPage'

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
  
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/customers" />} />
          <Route path="/customers" element={<CustomersPage />} />
          <Route path="/loan-applications" element={<LoanApplicationsPage />} />
          <Route path="/documents" element={<DocumentsPage />} />
          <Route path="/support-tickets" element={<SupportTicketsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App