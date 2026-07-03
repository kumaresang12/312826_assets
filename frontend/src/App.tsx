import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import FarmersPage from './pages/FarmersPage'
import CropsPage from './pages/CropsPage'
import ProcurementOrdersPage from './pages/Procurement-ordersPage'

function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')
  
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/farmers" />} />
          <Route path="/farmers" element={<FarmersPage />} />
          <Route path="/marketplace" element={<CropsPage />} />
          <Route path="/orders" element={<ProcurementOrdersPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App