import { useNavigate } from 'react-router-dom';
export default function TestPage() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <div className="empty-state-icon">🧪</div>
      <div className="empty-state-title">Test Agents</div>
      <p className="empty-state-text">Use the Agents page to test agent configurations.</p>
      <button className="btn btn-primary" onClick={() => navigate('/agents')}>Go to Agents</button>
    </div>
  );
}