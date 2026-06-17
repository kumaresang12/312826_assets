import { useNavigate } from 'react-router-dom';
export default function ReleasePage() {
  const navigate = useNavigate();
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Release Bed</h1>
      </div>
      <div className="card">
        <p>Bed releases are managed from the Beds page.</p>
        <button className="btn btn-primary" onClick={() => navigate('/beds')}>Go to Beds</button>
      </div>
    </div>
  );
}