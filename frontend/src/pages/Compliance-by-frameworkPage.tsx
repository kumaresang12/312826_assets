import { useNavigate } from 'react-router-dom';
export default function ComplianceByFrameworkPage() {
  const navigate = useNavigate();
  return (
    <div className="card card-body">
      <h2>Compliance by Framework</h2>
      <p>This data is displayed on the main dashboard.</p>
      <button className="btn btn-primary" onClick={() => navigate('/dashboard')}>Go to Dashboard</button>
    </div>
  );
}