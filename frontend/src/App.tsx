import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import CloudAccountsPage from './pages/CloudAccountsPage'
import CloudAccountDetailPage from './pages/CloudAccountDetailPage'
import CostDataPage from './pages/CostDataPage'
import CostAlertsPage from './pages/CostAlertsPage'
import CostAlertDetailPage from './pages/CostAlertDetailPage'

function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')
  
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/accounts" element={<CloudAccountsPage />} />
          <Route path="/accounts/:id" element={<CloudAccountDetailPage />} />
          <Route path="/cost-data" element={<CostDataPage />} />
          <Route path="/alerts" element={<CostAlertsPage />} />
          <Route path="/alerts/:id" element={<CostAlertDetailPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App