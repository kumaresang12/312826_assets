import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import PostsPage from './pages/PostsPage';
import IncrementViewPage from './pages/Increment-viewPage';
import SlugPage from './pages/SlugPage';
import UsersPage from './pages/UsersPage';
import TagsPage from './pages/TagsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><SlugPage /></Layout>} />
        <Route path="/blog/:slug" element={<Layout><IncrementViewPage /></Layout>} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/dashboard/posts" element={<Layout><PostsPage /></Layout>} />
        <Route path="/dashboard/posts/new" element={<Layout><PostsPage isNew /></Layout>} />
        <Route path="/dashboard/posts/:id" element={<Layout><PostsPage /></Layout>} />
        <Route path="/admin/users" element={<Layout><UsersPage /></Layout>} />
        <Route path="/admin/tags" element={<Layout><TagsPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;