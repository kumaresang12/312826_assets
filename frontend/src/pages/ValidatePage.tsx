import { useNavigate } from 'react-router-dom';
export default function ValidatePage() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <div className="empty-state-icon">✓</div>
      <div className="empty-state-title">Validate Extractions</div>
      <p className="empty-state-text">Use the Extractions page to validate extracted data.</p>
      <button className="btn btn-primary" onClick={() => navigate('/extractions')}>Go to Extractions</button>
    </div>
  );
}