import { Routes, Route } from 'react-router-dom';
import LandingPage from './components/LandingPage';
import WorklistPage from './components/WorklistPage';

function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/worklist" element={<WorklistPage />} />
    </Routes>
  );
}

export default App;
