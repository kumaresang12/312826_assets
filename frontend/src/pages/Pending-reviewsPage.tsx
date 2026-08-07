import { Navigate } from 'react-router-dom';
export default function PendingReviewsPage() {
  return <Navigate to="/students?status=PENDING" replace />;
}