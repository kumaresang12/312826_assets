import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import WorklistPage from './pages/1558wdefaultid0470Page';
import WorklistGroupedPage from './pages/1558wdefaultid01976Page';
import DashboardPage from './pages/Desktop95id03786Page';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/worklist/grouped" element={<Layout><WorklistGroupedPage /></Layout>} />
        <Route path="/marketplace" element={<Layout><div>Marketplace</div></Layout>} />
        <Route path="/marketplace/:id" element={<Layout><div>Marketplace Detail</div></Layout>} />
        <Route path="/projects" element={<Layout><div>Projects</div></Layout>} />
        <Route path="/projects/:id" element={<Layout><div>Project Detail</div></Layout>} />
        <Route path="/favorites" element={<Layout><div>Favorites</div></Layout>} />
        <Route path="/chats" element={<Layout><div>Chats</div></Layout>} />
        <Route path="/chats/:id" element={<Layout><div>Chat Detail</div></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;