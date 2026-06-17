import { useNavigate } from 'react-router-dom';
export default function PaymentsPage() {
  const navigate = useNavigate();
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Payments</h1>
      </div>
      <div className="card">
        <div className="empty-state">
          <div className="empty-state-text">Payments are recorded on individual invoices.</div>
          <button className="btn btn-primary" onClick={() => navigate('/billing')}>Go to Billing</button>
        </div>
      </div>
    </div>
  );
}