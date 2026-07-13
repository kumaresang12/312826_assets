import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import CustomersPage from './pages/CustomersPage'
import LoansPage from './pages/LoansPage'
import PaymentsPage from './pages/PaymentsPage'
import DocumentsPage from './pages/DocumentsPage'

function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')
  
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/customers" />} />
        <Route path="/customers" element={<Layout><CustomersPage /></Layout>} />
        <Route path="/loans" element={<Layout><LoansPage /></Layout>} />
        <Route path="/payments" element={<Layout><PaymentsPage /></Layout>} />
        <Route path="/documents" element={<Layout><DocumentsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App