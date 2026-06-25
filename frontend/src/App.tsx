import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { BASE } from './api-client';
import Homeid2237190Page from './pages/Homeid2237190Page';

const basename = BASE || '/';

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Homeid2237190Page />} />
        <Route path="/dashboard" element={<Homeid2237190Page />} />
        <Route path="/worklist" element={<Homeid2237190Page />} />
        <Route path="/marketplace" element={<Homeid2237190Page />} />
        <Route path="/projects" element={<Homeid2237190Page />} />
        <Route path="/favorites" element={<Homeid2237190Page />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;