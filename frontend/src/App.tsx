import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import WorklistHierarchicalPage from './pages/WorklistHierarchicalPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function DashboardStub() { return <div className="stub-page">Dashboard</div>; }
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/worklist" replace />} />
        <Route path="/worklist" element={<Layout><WorklistHierarchicalPage /></Layout>} />
        <Route path="/dashboard" element={<Layout><DashboardStub /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;