import { useNavigate } from 'react-router-dom';
export default function RecordPaymentPage() {
  const navigate = useNavigate();
  return (
    <div className="card">
      <p>Record Payment action is handled in the EMI Payments page.</p>
      <button className="btn btn-primary" onClick={() => navigate('/emi-payments')}>Go to EMI Payments</button>
    </div>
  );
}