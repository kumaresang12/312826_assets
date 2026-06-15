import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_workflow, start_workflow, pause_workflow } from '../api-client';
import type { WorkflowDetailResponse } from '../types';
export default function WorkflowDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [workflow, setWorkflow] = useState<WorkflowDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try { setWorkflow(await get_workflow(id)); }
      catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const handleStart = async () => {
    if (!id) return;
    setActionLoading(true);
    try {
      const updated = await start_workflow(id);
      setWorkflow(prev => prev ? { ...prev, status: updated.status } : prev);
    } catch (e) { setError((e as Error).message); }
    finally { setActionLoading(false); }
  };
  const handlePause = async () => {
    if (!id) return;
    setActionLoading(true);
    try {
      const updated = await pause_workflow(id);
      setWorkflow(prev => prev ? { ...prev, status: updated.status } : prev);
    } catch (e) { setError((e as Error).message); }
    finally { setActionLoading(false); }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!workflow) return <div className="error">Workflow not found</div>;
  return (
    <>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{workflow.name}</h1>
        </div>
        <div className="btn-group">
          {workflow.status !== 'active' && <button className="btn btn-primary" onClick={handleStart} disabled={actionLoading}>{actionLoading ? '...' : 'Start'}</button>}
          {workflow.status === 'active' && <button className="btn btn-warning" onClick={handlePause} disabled={actionLoading}>{actionLoading ? '...' : 'Pause'}</button>}
        </div>
      </div>
      <div className="detail-grid">
        <div className="card"><h3>Details</h3>
          <div className="detail-row"><span>Status:</span><span className={`pill pill-${workflow.status}`}>{workflow.status}</span></div>
          <div className="detail-row"><span>Type:</span><span className="tag">{workflow.workflow_type}</span></div>
          <div className="detail-row"><span>Total Runs:</span><span>{workflow.total_runs}</span></div>
          <div className="detail-row"><span>Successful:</span><span>{workflow.successful_runs}</span></div>
          <div className="detail-row"><span>Last Run:</span><span>{workflow.last_run_at ? new Date(workflow.last_run_at).toLocaleString() : '-'}</span></div>
        </div>
        {workflow.steps && workflow.steps.length > 0 && (
          <div className="card"><h3>Steps ({workflow.steps.length})</h3>
            {workflow.steps.map((step, idx) => (
              <div key={idx} className="step-item">
                <strong>{step.name}</strong> - {step.step_type}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}