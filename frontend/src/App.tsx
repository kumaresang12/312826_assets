import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import Dashboard from "./components/Dashboard";
import WorklistTable from "./components/WorklistTable";
import WorklistGrouped from "./components/WorklistGrouped";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="worklist" element={<WorklistTable />} />
        <Route path="worklist/grouped" element={<WorklistGrouped />} />
      </Route>
    </Routes>
  );
}

export default App;
