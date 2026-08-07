import { useNavigate } from 'react-router-dom';
export default function UsersPage() {
  const navigate = useNavigate();
  return (
    <div className="card">
      <p>User management is available in Settings.</p>
      <button className="btn btn-primary" onClick={() => navigate('/settings')}>Go to Settings</button>
    </div>
  );
}