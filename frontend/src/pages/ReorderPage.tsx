import { useNavigate } from 'react-router-dom';
export default function ReorderPage() {
  const navigate = useNavigate();
  return (
    <div className="card">
      <p>Category reordering is available in Settings &gt; Categories.</p>
      <button className="btn btn-primary" onClick={() => navigate('/settings')}>Go to Settings</button>
    </div>
  );
}