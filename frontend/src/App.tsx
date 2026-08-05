import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import ExpensesPage from './pages/ExpensesPage'
import SubmitPage from './pages/SubmitPage'
import ApprovePage from './pages/ApprovePage'
import RejectPage from './pages/RejectPage'
import ReceiptsPage from './pages/ReceiptsPage'
import UsersPage from './pages/UsersPage'
import SummaryPage from './pages/SummaryPage'

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={BASE}>
      <Routes>
        <Route path="/" element={<Navigate to="/expenses" />} />
        <Route path="/*" element={
          <Layout>
            <Routes>
              <Route path="/expenses" element={<ExpensesPage />} />
              <Route path="/submit" element={<SubmitPage />} />
              <Route path="/approve" element={<ApprovePage />} />
              <Route path="/reject" element={<RejectPage />} />
              <Route path="/receipts" element={<ReceiptsPage />} />
              <Route path="/users" element={<UsersPage />} />
              <Route path="/summary" element={<SummaryPage />} />
            </Routes>
          </Layout>
        } />
      </Routes>
    </BrowserRouter>
  )
}

export default App