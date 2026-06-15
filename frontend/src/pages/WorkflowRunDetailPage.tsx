import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_workflow_run } from '../api-client';
import type { WorkflowRunResponse } from '../types';

export default function WorkflowRunDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [run, setRun] = useState<WorkflowRunResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await get_workflow_run(id);
        setRun(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) return <div className="loading">Loading workflow run...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!run) return <div className="empty">Workflow run not found</div>;

  return (
    <div className="page">
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        <h1>Workflow Run Details</h1>
      </div>
      <div className="detail-card">
        <div className="detail-row"><strong>ID:</strong> {run.id}</div>
        <div className="detail-row"><strong>Workflow ID:</strong> {run.workflow_id}</div>
        <div className="detail-row"><strong>Status:</strong> <span className={`status-badge status-${run.status}`}>{run.status}</span></div>
        <div className="detail-row"><strong>Started At:</strong> {run.started_at || '-'}</div>
        <div className="detail-row"><strong>Completed At:</strong> {run.completed_at || '-'}</div>
        <div className="detail-row"><strong>Created At:</strong> {run.created_at}</div>
        {run.error_message && <div className="detail-row"><strong>Error:</strong> {run.error_message}</div>}
        {run.input_data && (
          <div className="detail-row">
            <strong>Input Data:</strong>
            <pre>{JSON.stringify(run.input_data, null, 2)}</pre>
          </div>
        )}
        {run.output_data && (
          <div className="detail-row">
            <strong>Output Data:</strong>
            <pre>{JSON.stringify(run.output_data, null, 2)}</pre>
          </div>
        )}
      </div>
      <div className="detail-actions">
        <button className="btn btn-secondary" onClick={() => navigate(`/workflows/${run.workflow_id}`)}>View Workflow</button>
      </div>
    </div>
  );
}