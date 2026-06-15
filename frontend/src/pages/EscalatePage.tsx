import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_approval_workflow, escalate_approval_workflow } from '../api-client';
import type { ApprovalWorkflowDetailResponse } from '../types';

export default function EscalatePage() {
  const { workflowId } = useParams<{ workflowId: string }>();
  const navigate = useNavigate();
  const [workflow, setWorkflow] = useState<ApprovalWorkflowDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [escalating, setEscalating] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!workflowId) return;
      try {
        const data = await get_approval_workflow(workflowId);
        setWorkflow(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [workflowId]);

  const handleEscalate = async () => {
    if (!workflowId) return;
    setEscalating(true);
    try {
      await escalate_approval_workflow(workflowId);
      setToast('Workflow escalated successfully');
      setTimeout(() => navigate(-1), 1500);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setEscalating(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!workflow) return <div className="error">Workflow not found</div>;

  return (
    <div className="page">
      {toast && <div className="toast">{toast}</div>}
      <div className="page-header">
        <button onClick={() => navigate(-1)} className="btn btn-secondary">Back</button>
        <h1>Escalate Workflow</h1>
      </div>
      <div className="detail-card">
        <p><strong>ID:</strong> {workflow.id}</p>
        <p><strong>Application ID:</strong> {workflow.application_id}</p>
        <p><strong>Status:</strong> {workflow.status}</p>
        <p><strong>Current Level:</strong> {workflow.current_level}</p>
      </div>
      <button onClick={handleEscalate} disabled={escalating} className="btn btn-primary">
        {escalating ? 'Escalating...' : 'Escalate Workflow'}
      </button>
    </div>
  );
}