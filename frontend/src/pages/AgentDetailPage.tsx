import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_agent } from '../api-client';
import type { AgentResponse } from '../types';

export default function AgentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [agent, setAgent] = useState<AgentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await get_agent(id);
        setAgent(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) return <div className="loading">Loading agent...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!agent) return <div className="empty">Agent not found</div>;

  return (
    <div className="page">
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        <h1>Agent Details</h1>
      </div>
      <div className="detail-card">
        <div className="detail-row"><strong>ID:</strong> {agent.id}</div>
        <div className="detail-row"><strong>Name:</strong> {agent.name}</div>
        <div className="detail-row"><strong>Type:</strong> {agent.agent_type}</div>
        <div className="detail-row"><strong>Active:</strong> {agent.is_active ? 'Yes' : 'No'}</div>
        <div className="detail-row"><strong>Description:</strong> {agent.description || '-'}</div>
        <div className="detail-row"><strong>Created:</strong> {agent.created_at}</div>
        <div className="detail-row"><strong>Updated:</strong> {agent.updated_at}</div>
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}