import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import Dashboard from "./components/Dashboard";
import TowerRegistry from "./components/TowerRegistry";
import TenantWizard from "./components/TenantWizard";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="towers" element={<TowerRegistry />} />
        <Route path="tenants/:tenantId/*" element={<TenantWizard />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default App;
