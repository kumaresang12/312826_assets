import { useNavigate } from 'react-router-dom';

export default function PublishPage() {
  const navigate = useNavigate();
  return (
    <div className="card">
      <h1 className="page-title">Publish Agent</h1>
      <p style={{ marginTop: '1rem', color: 'var(--text-muted)' }}>Use the agent creation wizard to publish agents.</p>
      <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => navigate('/agents/create')}>Go to Agent Wizard</button>
    </div>
  );
}