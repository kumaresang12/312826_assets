import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "./App.css";
import Sidebar from "./components/Sidebar";
import RequestsList from "./pages/RequestsList";
import RaiseRequest from "./pages/RaiseRequest";
import AssignEmployee from "./pages/AssignEmployee";
import Dashboard from "./pages/Dashboard";
import EmployeeProfiles from "./pages/EmployeeProfiles";
import Reports from "./pages/Reports";
import MyWorklist from "./pages/MyWorklist";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function App() {
  return (
    <BrowserRouter basename={BASE}>
      <div className="app-container">
        <Sidebar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Navigate to="/requests" replace />} />
            <Route path="/requests" element={<RequestsList />} />
            <Route path="/requests/new" element={<RaiseRequest />} />
            <Route path="/requests/:caseId/assign" element={<AssignEmployee />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/employees" element={<EmployeeProfiles />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/worklist" element={<MyWorklist />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
