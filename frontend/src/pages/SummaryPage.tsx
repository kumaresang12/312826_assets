import { useNavigate } from 'react-router-dom';
export default function SummaryPage() {
  const navigate = useNavigate();
  return (
    <div className="card">
      <div className="card-body" style={{ textAlign: 'center', padding: '60px' }}>
        <h2>Parity Summary</h2>
        <p style={{ color: 'var(--text-secondary)', marginTop: '12px' }}>
          View detailed parity validation statistics on the Parity Validations page.
        </p>
        <button className="btn btn-primary" style={{ marginTop: '24px' }} onClick={() => navigate('/parity-validations')}>
          Go to Parity Validations
        </button>
      </div>
    </div>
  );
}