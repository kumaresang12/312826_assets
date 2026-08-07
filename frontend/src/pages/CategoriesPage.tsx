import { useNavigate } from 'react-router-dom';
export default function CategoriesPage() {
  const navigate = useNavigate();
  return (
    <div className="card">
      <p>Categories are managed in Settings.</p>
      <button className="btn btn-primary" onClick={() => navigate('/settings')}>Go to Settings</button>
    </div>
  );
}