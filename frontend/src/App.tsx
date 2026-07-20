import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import WorklistTable from "./components/WorklistTable";
import WorklistGrouped from "./components/WorklistGrouped";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Navigate to="/worklist" replace />} />
        <Route path="worklist" element={<WorklistTable />} />
        <Route path="worklist/grouped" element={<WorklistGrouped />} />
      </Route>
    </Routes>
  );
}

export default App;
