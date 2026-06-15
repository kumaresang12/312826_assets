import { useNavigate } from 'react-router-dom';
export default function ExtractPage() {
  const navigate = useNavigate();
  return (
    <div className="card">
      <div className="empty-state">
        <div className="empty-state-title">Extract Document</div>
        <p className="empty-state-text">Navigate to a specific document to trigger extraction.</p>
        <button className="btn btn-primary" onClick={() => navigate('/documents')}>Go to Documents</button>
      </div>
    </div>
  );
}