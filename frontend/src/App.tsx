/**
 * Main App component with layout and routing
 */

import { Routes, Route } from "react-router-dom";
import Header from "./components/Header";
import Sidebar from "./components/Sidebar";
import FloatingActionButton from "./components/FloatingActionButton";
import WorklistPage from "./pages/WorklistPage";

// Placeholder pages for other routes
function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="main-content">
      <div className="main-inner">
        <div className="page-header">
          <h1 className="page-title">{title}</h1>
          <p className="page-subtitle">This page is coming soon</p>
        </div>
      </div>
    </div>
  );
}

function App() {
  return (
    <div className="app-layout">
      <Header />
      <Sidebar />
      <Routes>
        <Route path="/" element={<WorklistPage />} />
        <Route path="/dashboard" element={<PlaceholderPage title="Dashboard" />} />
        <Route path="/marketplace" element={<PlaceholderPage title="Marketplace" />} />
        <Route path="/projects" element={<PlaceholderPage title="Projects" />} />
        <Route path="/projects/new" element={<PlaceholderPage title="Create Project" />} />
        <Route path="/projects/:id" element={<PlaceholderPage title="Project Details" />} />
        <Route path="/favorites" element={<PlaceholderPage title="Favorites" />} />
        <Route path="/new-chat" element={<PlaceholderPage title="New Chat" />} />
        <Route path="/chats/new" element={<PlaceholderPage title="Start New Chat" />} />
        <Route path="/chats/:id" element={<PlaceholderPage title="Chat" />} />
      </Routes>
      <FloatingActionButton />
    </div>
  );
}

export default App;
