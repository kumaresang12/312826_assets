import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DoctorsPage from './pages/DoctorsPage'
import SchedulesPage from './pages/SchedulesPage'
import BillsPage from './pages/BillsPage'

function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/doctors" />} />
          <Route path="/doctors" element={<DoctorsPage />} />
          <Route path="/schedules" element={<SchedulesPage />} />
          <Route path="/billing" element={<BillsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App