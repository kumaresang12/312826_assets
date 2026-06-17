import { useNavigate } from 'react-router-dom';
export default function AssignPage() {
  const navigate = useNavigate();
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Assign Bed</h1>
      </div>
      <div className="card">
        <p>Bed assignments are managed from the Beds page.</p>
        <button className="btn btn-primary" onClick={() => navigate('/beds')}>Go to Beds</button>
      </div>
    </div>
  );
}