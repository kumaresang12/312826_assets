import { useNavigate } from 'react-router-dom';
export default function RejectPage() {
  const navigate = useNavigate();
  return (
    <div className="card">
      <p>Reject action is handled in the Loan Application Detail page.</p>
      <button className="btn btn-primary" onClick={() => navigate('/loan-applications')}>Go to Loan Applications</button>
    </div>
  );
}