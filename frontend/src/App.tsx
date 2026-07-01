import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import UserGuidePageid7155303Page from './pages/UserGuidePageid7155303Page';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/help" replace />} />
        <Route path="/help" element={<Layout><UserGuidePageid7155303Page /></Layout>} />
        <Route path="/help/user-guide" element={<Layout><UserGuidePageid7155303Page /></Layout>} />
        <Route path="/help/product-walkthrough" element={<Layout><UserGuidePageid7155303Page initialTab="product_walkthrough" /></Layout>} />
        <Route path="/help/training" element={<Layout><UserGuidePageid7155303Page initialTab="training" /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;