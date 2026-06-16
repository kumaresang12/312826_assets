import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { BASE } from './api-client';
import Desktop95Page from './pages/Desktop95id03786Page';

const basename = BASE || '/';

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Desktop95Page />} />
        <Route path="/dashboard" element={<Navigate to="/" replace />} />
        <Route path="/worklist" element={<Desktop95Page />} />
        <Route path="/marketplace" element={<Desktop95Page />} />
        <Route path="/projects" element={<Desktop95Page />} />
        <Route path="/favorites" element={<Desktop95Page />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;