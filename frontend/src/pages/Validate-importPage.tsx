import { Navigate } from 'react-router-dom';
export default function ValidateImportPage() {
  return <Navigate to="/admin/bulk-import" replace />;
}