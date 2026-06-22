import { useNavigate } from 'react-router-dom';
export default function SummaryPage() {
  const navigate = useNavigate();
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Summary</h1>
      </div>
      <div className="card">
        <div className="card-body">
          <p>View the full migration summary on the Dashboard.</p>
          <button className="btn btn-primary" onClick={() => navigate('/')} style={{ marginTop: '1rem' }}>Go to Dashboard</button>
        </div>
      </div>
    </div>
  );
}