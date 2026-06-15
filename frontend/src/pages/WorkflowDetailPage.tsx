import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_workflow } from '../api-client';
import type { WorkflowResponse } from '../types';

export default function WorkflowDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [workflow, setWorkflow] = useState<WorkflowResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await get_workflow(id);
        setWorkflow(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) return <div className="loading">Loading workflow...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!workflow) return <div className="empty">Workflow not found</div>;

  return (
    <div className="page">
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        <h1>Workflow Details</h1>
      </div>
      <div className="detail-card">
        <div className="detail-row"><strong>ID:</strong> {workflow.id}</div>
        <div className="detail-row"><strong>Name:</strong> {workflow.name}</div>
        <div className="detail-row"><strong>Description:</strong> {workflow.description || '-'}</div>
        <div className="detail-row"><strong>Created:</strong> {workflow.created_at}</div>
        <div className="detail-row"><strong>Updated:</strong> {workflow.updated_at}</div>
      </div>
      <div className="detail-actions">
        <button className="btn btn-secondary" onClick={() => navigate('/workflow-runs')}>View Runs</button>
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}