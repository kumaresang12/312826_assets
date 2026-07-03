import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import PatientsPage from './pages/PatientsPage'
import MedicationsPage from './pages/MedicationsPage'
import AdministerPage from './pages/AdministerPage'
import LabOrdersPage from './pages/Lab-ordersPage'
import UsersPage from './pages/UsersPage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/patients" />} />
          <Route path="/patients" element={<PatientsPage />} />
          <Route path="/medications" element={<MedicationsPage />} />
          <Route path="/administer" element={<AdministerPage />} />
          <Route path="/lab-orders" element={<LabOrdersPage />} />
          <Route path="/users" element={<UsersPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App