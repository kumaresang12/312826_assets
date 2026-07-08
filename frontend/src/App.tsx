import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import ModulesPage from './pages/ModulesPage'
import PipelinesPage from './pages/PipelinesPage'
import TasksPage from './pages/TasksPage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/modules" />} />
          <Route path="/modules" element={<ModulesPage />} />
          <Route path="/pipelines" element={<PipelinesPage />} />
          <Route path="/tasks" element={<TasksPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App