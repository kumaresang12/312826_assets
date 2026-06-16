import { useNavigate } from 'react-router-dom';

export default function LineItemsPage() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <div className="empty-icon">📋</div>
      <div className="empty-title">Line Items</div>
      <div className="empty-text">Line items are managed within individual claims. Please navigate to a specific claim to view or edit line items.</div>
      <button className="btn btn-primary" onClick={() => navigate('/claims')}>Go to Claims</button>
    </div>
  );
}