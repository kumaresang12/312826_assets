import { useNavigate } from 'react-router-dom';

export default function PaymentsPage() {
  const navigate = useNavigate();
  return (
    <div className="card">
      <h2>Payments</h2>
      <p>Payments are managed through invoices. Please visit the Invoices section to record payments.</p>
      <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => navigate('/invoices')}>
        Go to Invoices
      </button>
    </div>
  );
}