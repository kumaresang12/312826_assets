import { useNavigate } from 'react-router-dom';
export default function DecisionPage() {
  const navigate = useNavigate();
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Decision Page</h1></div>
      <p>Please use the application detail page to record decisions.</p>
      <button className="btn btn-primary" onClick={() => navigate('/applications')}>Go to Applications</button>
    </div>
  );
}