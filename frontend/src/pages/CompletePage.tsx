import { useNavigate } from 'react-router-dom';
export default function CompletePage() {
  const navigate = useNavigate();
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Complete Page</h1></div>
      <p>Please use the Tasks page to complete tasks.</p>
      <button className="btn btn-primary" onClick={() => navigate('/tasks')}>Go to Tasks</button>
    </div>
  );
}