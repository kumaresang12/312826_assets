import { useNavigate } from 'react-router-dom';
export default function ProcessPage() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <div className="empty-state-icon">⚙️</div>
      <div className="empty-state-title">Process Documents</div>
      <p className="empty-state-text">Use the Documents page to process individual documents.</p>
      <button className="btn btn-primary" onClick={() => navigate('/documents')}>Go to Documents</button>
    </div>
  );
}