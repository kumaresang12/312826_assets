import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import WorklistPage from './pages/1558wdefault(id-0:470)Page';
import WorklistGroupedPage from './pages/WorklistGroupedPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout><Navigate to="/dashboard" replace /></Layout>} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/worklist-grouped" element={<Layout><WorklistGroupedPage /></Layout>} />
        <Route path="/marketplace" element={<Layout><div>Marketplace (placeholder)</div></Layout>} />
        <Route path="/projects" element={<Layout><div>Projects (placeholder)</div></Layout>} />
        <Route path="/projects/:id" element={<Layout><div>Project Detail (placeholder)</div></Layout>} />
        <Route path="/favorites" element={<Layout><div>Favorites (placeholder)</div></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;