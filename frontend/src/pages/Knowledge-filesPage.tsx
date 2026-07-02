import { useNavigate } from 'react-router-dom';

export default function KnowledgeFilesPage() {
  const navigate = useNavigate();
  return (
    <div className="card">
      <h1 className="page-title">Knowledge Files</h1>
      <p style={{ marginTop: '1rem', color: 'var(--text-muted)' }}>Manage knowledge files through the agent creation wizard.</p>
      <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => navigate('/agents/create')}>Go to Agent Wizard</button>
    </div>
  );
}