import { useNavigate } from 'react-router-dom';
export default function ResolvePage() {
  const navigate = useNavigate();
  return (
    <div className="card card-body">
      <h2>Escalation Resolved</h2>
      <p>This page is accessed via the escalation resolution action.</p>
      <button className="btn btn-primary" onClick={() => navigate('/escalations')}>Back to Escalations</button>
    </div>
  );
}