import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_analysis, run_analysis } from '../api-client';
import type { AnalysisDetailResponse } from '../types';
export default function AnalysisDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [analysis, setAnalysis] = useState<AnalysisDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try { setAnalysis(await get_analysis(id)); }
      catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const handleRun = async () => {
    if (!id) return;
    setRunning(true);
    try {
      await run_analysis(id);
      setAnalysis(prev => prev ? { ...prev, status: 'running' } : prev);
    } catch (e) { setError((e as Error).message); }
    finally { setRunning(false); }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!analysis) return <div className="error">Analysis not found</div>;
  return (
    <>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{analysis.name}</h1>
        </div>
        <button className="btn btn-primary" onClick={handleRun} disabled={running || analysis.status === 'running'}>{running ? 'Starting...' : 'Run Analysis'}</button>
      </div>
      <div className="detail-grid">
        <div className="card"><h3>Details</h3>
          <div className="detail-row"><span>Type:</span><span className="tag">{analysis.analysis_type}</span></div>
          <div className="detail-row"><span>Status:</span><span className={`pill pill-${analysis.status}`}>{analysis.status}</span></div>
          <div className="detail-row"><span>Created:</span><span>{new Date(analysis.created_at).toLocaleString()}</span></div>
        </div>
        {analysis.results && (
          <div className="card"><h3>Results</h3><pre>{JSON.stringify(analysis.results, null, 2)}</pre></div>
        )}
      </div>
    </>
  );
}