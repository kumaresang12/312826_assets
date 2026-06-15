import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_pipeline, execute_pipeline } from '../api-client';
import type { PipelineResponse } from '../types';

export default function PipelineDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [pipeline, setPipeline] = useState<PipelineResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [executing, setExecuting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await get_pipeline(id);
        setPipeline(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleExecute = async () => {
    if (!id) return;
    setExecuting(true);
    try {
      const execution = await execute_pipeline(id, {});
      setToast('Pipeline execution started');
      navigate(`/executions/${execution.id}`);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setExecuting(false);
    }
  };

  if (loading) return <div className="loading">Loading pipeline...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!pipeline) return <div className="empty">Pipeline not found</div>;

  return (
    <div className="page">
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        <h1>Pipeline Details</h1>
      </div>
      <div className="detail-card">
        <div className="detail-row"><strong>ID:</strong> {pipeline.id}</div>
        <div className="detail-row"><strong>Name:</strong> {pipeline.name}</div>
        <div className="detail-row"><strong>Description:</strong> {pipeline.description || '-'}</div>
        <div className="detail-row"><strong>Created:</strong> {pipeline.created_at}</div>
        <div className="detail-row"><strong>Updated:</strong> {pipeline.updated_at}</div>
        <div className="detail-row">
          <strong>Steps:</strong>
          <pre>{JSON.stringify(pipeline.steps, null, 2)}</pre>
        </div>
      </div>
      <div className="detail-actions">
        <button className="btn btn-primary" onClick={handleExecute} disabled={executing}>
          {executing ? 'Starting...' : 'Execute Pipeline'}
        </button>
        <button className="btn btn-secondary" onClick={() => navigate('/executions')}>View Executions</button>
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}