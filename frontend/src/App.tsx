import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import WorklistPage from './pages/1558wdefaultid0470Page';
import WorklistGroupedPage from './pages/1558wdefaultid01976Page';
import Desktop95Page from './pages/Desktop95id03786Page';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/home" replace />} />
        <Route path="/home" element={<Desktop95Page />} />
        <Route path="/ai-starters" element={<Desktop95Page />} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/worklist/grouped" element={<Layout><WorklistGroupedPage /></Layout>} />
        <Route path="/dashboard" element={<Layout><div>Dashboard Page</div></Layout>} />
        <Route path="/marketplace" element={<Layout><div>Marketplace Page</div></Layout>} />
        <Route path="/marketplace/:id" element={<Layout><div>Marketplace Detail Page</div></Layout>} />
        <Route path="/projects" element={<Layout><div>Projects Page</div></Layout>} />
        <Route path="/projects/:id" element={<Layout><div>Project Detail Page</div></Layout>} />
        <Route path="/favorites" element={<Layout><div>Favorites Page</div></Layout>} />
        <Route path="/chats" element={<Layout><div>Chats Page</div></Layout>} />
        <Route path="/chats/:id" element={<Layout><div>Chat Detail Page</div></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;