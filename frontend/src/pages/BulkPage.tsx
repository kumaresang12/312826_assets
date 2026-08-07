import { useNavigate } from 'react-router-dom';
export default function BulkPage() {
  const navigate = useNavigate();
  return (
    <div className="card">
      <p>Bulk operations are available on the All Requests page.</p>
      <button className="btn btn-primary" onClick={() => navigate('/requests')}>Go to All Requests</button>
    </div>
  );
}