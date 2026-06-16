import { useNavigate } from 'react-router-dom';

export default function ReconcilePage() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <div className="empty-icon">💳</div>
      <div className="empty-title">Reconcile Payments</div>
      <div className="empty-text">Payment reconciliation is managed from the Payments page. Click the checkmark icon on any pending payment to reconcile it.</div>
      <button className="btn btn-primary" onClick={() => navigate('/payments')}>Go to Payments</button>
    </div>
  );
}