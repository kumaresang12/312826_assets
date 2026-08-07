import { Navigate } from 'react-router-dom';
export default function OverridePage() {
  return <Navigate to="/students" replace />;
}