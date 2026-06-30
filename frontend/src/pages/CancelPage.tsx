import { useNavigate } from 'react-router-dom';

export default function CancelPage() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <h2>Page Not Found</h2>
      <p>The page you are looking for does not exist.</p>
      <button className="btn btn-primary" onClick={() => navigate('/dashboard')}>Go to Dashboard</button>
    </div>
  );
}