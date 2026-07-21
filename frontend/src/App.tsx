import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import Attendance from './components/Attendance';
import Reports from './components/Reports';
import ClassManagement from './components/ClassManagement';
import StudentDetail from './components/StudentDetail';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="attendance" element={<Attendance />} />
        <Route path="attendance/:classId" element={<Attendance />} />
        <Route path="reports" element={<Reports />} />
        <Route path="reports/:classId" element={<Reports />} />
        <Route path="classes" element={<ClassManagement />} />
        <Route path="classes/:classId" element={<ClassManagement />} />
        <Route path="students/:studentId" element={<StudentDetail />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default App;
