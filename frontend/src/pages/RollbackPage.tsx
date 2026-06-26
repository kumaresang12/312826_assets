import { Navigate } from 'react-router-dom';
export default function RollbackPage() {
  return <Navigate to="/deployments" replace />;
}