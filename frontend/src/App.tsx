import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import ListsPage from './pages/ListsPage'
import ReversePage from './pages/ReversePage'
import TestCasesPage from './pages/TestCasesPage'
import RunPage from './pages/RunPage'
import OperationsPage from './pages/OperationsPage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/lists" />} />
          <Route path="/lists" element={<ListsPage />} />
          <Route path="/lists/:id" element={<ReversePage />} />
          <Route path="/test-cases" element={<TestCasesPage />} />
          <Route path="/test-cases/:id" element={<RunPage />} />
          <Route path="/operations" element={<OperationsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}