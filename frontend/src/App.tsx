import { Routes, Route } from "react-router-dom";
import Header from "./components/Header";
import Sidebar from "./components/Sidebar";
import Worklist from "./components/Worklist";
import AIChatButton from "./components/AIChatButton";

function App() {
  return (
    <div className="app-layout">
      <Header />
      <Sidebar />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Worklist />} />
          <Route path="/worklist" element={<Worklist />} />
          <Route path="/dashboard" element={<PlaceholderPage title="Dashboard" />} />
          <Route path="/marketplace" element={<PlaceholderPage title="Marketplace" />} />
          <Route path="/projects" element={<PlaceholderPage title="Projects" />} />
          <Route path="/favorites" element={<PlaceholderPage title="Favorites" />} />
        </Routes>
      </main>
      <AIChatButton />
    </div>
  );
}

function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="main-container">
      <div className="page-header">
        <h1 className="page-title">{title}</h1>
        <p className="page-subtitle">This page is coming soon.</p>
      </div>
    </div>
  );
}

export default App;
