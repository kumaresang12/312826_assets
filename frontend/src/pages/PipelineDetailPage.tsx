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
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try { setPipeline(await get_pipeline(id)); }
      catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const handleExecute = async () => {
    if (!id) return;
    setExecuting(true);
    try {
      const exec = await execute_pipeline(id);
      navigate(`/executions/${exec.id}`);
    } catch (e) { setError((e as Error).message); }
    finally { setExecuting(false); }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!pipeline) return <div className="error">Pipeline not found</div>;
  return (
    <>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{pipeline.name}</h1>
          <p className="page-subtitle">{pipeline.description || 'No description'}</p>
        </div>
        <button className="btn btn-primary" onClick={handleExecute} disabled={executing}>{executing ? 'Executing...' : 'Execute Pipeline'}</button>
      </div>
      <div className="detail-grid">
        <div className="card"><h3>Details</h3>
          <div className="detail-row"><span>Type:</span><span className="tag">{pipeline.pipeline_type}</span></div>
          <div className="detail-row"><span>Status:</span><span className={`pill pill-${pipeline.status}`}>{pipeline.status}</span></div>
          <div className="detail-row"><span>Schedule:</span><span>{pipeline.schedule || '-'}</span></div>
          <div className="detail-row"><span>Timeout:</span><span>{pipeline.timeout_seconds}s</span></div>
          <div className="detail-row"><span>Total Executions:</span><span>{pipeline.total_executions}</span></div>
          <div className="detail-row"><span>Successful:</span><span>{pipeline.successful_executions}</span></div>
          <div className="detail-row"><span>Last Run:</span><span>{pipeline.last_run_at ? new Date(pipeline.last_run_at).toLocaleString() : '-'}</span></div>
        </div>
        <div className="card"><h3>Stages ({pipeline.stages.length})</h3>
          {pipeline.stages.map((stage, idx) => (
            <div key={idx} className="stage-item">
              <strong>{stage.name}</strong> - {stage.stage_type}
              {stage.config && typeof stage.config === 'object' && 'agent_id' in stage.config && <span> (Agent: {String(stage.config.agent_id).slice(0, 8)})</span>}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}