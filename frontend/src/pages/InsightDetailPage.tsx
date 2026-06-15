import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_insight, update_insight_status } from '../api-client';
import type { InsightDetailResponse } from '../types';
import { INSIGHT_STATUS_OPTIONS } from '../types';
export default function InsightDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [insight, setInsight] = useState<InsightDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try { setInsight(await get_insight(id)); }
      catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const handleStatusChange = async (status: string) => {
    if (!id) return;
    try {
      const updated = await update_insight_status(id, { status: status as 'new' | 'reviewed' | 'actioned' | 'dismissed' });
      setInsight(prev => prev ? { ...prev, status: updated.status } : prev);
    } catch (e) { setError((e as Error).message); }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!insight) return <div className="error">Insight not found</div>;
  return (
    <>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{insight.title}</h1>
        </div>
        <select className="form-select" value={insight.status} onChange={e => handleStatusChange(e.target.value)}>
          {INSIGHT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="detail-grid">
        <div className="card"><h3>Details</h3>
          <div className="detail-row"><span>Type:</span><span className="tag">{insight.insight_type}</span></div>
          <div className="detail-row"><span>Analysis:</span><span>{insight.analysis_id}</span></div>
          <div className="detail-row"><span>Created:</span><span>{new Date(insight.created_at).toLocaleString()}</span></div>
        </div>
        {insight.recommended_actions && insight.recommended_actions.length > 0 && (
          <div className="card"><h3>Recommended Actions</h3>
            <ul>{insight.recommended_actions.map((r: string, i: number) => <li key={i}>{r}</li>)}</ul>
          </div>
        )}
      </div>
    </>
  );
}