import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_insight, update_insight } from '../api-client';
import { InsightResponse, InsightUpdate, INSIGHT_STATUS_OPTIONS, InsightStatus } from '../types';
export default function InsightDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [insight, setInsight] = useState<InsightResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => { if (id) loadInsight(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadInsight = async () => { setLoading(true); try { const data = await get_insight(id!); setInsight(data); } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); } finally { setLoading(false); } };
  const handleStatusChange = async (status: InsightStatus) => { if (!insight) return; try { await update_insight(insight.id, { status }); setToast({ message: 'Status updated', type: 'success' }); loadInsight(); } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); } };
  const handleNotesBlur = async (notes: string) => { if (!insight) return; try { await update_insight(insight.id, { notes }); setToast({ message: 'Notes saved', type: 'success' }); } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); } };
  if (loading) return <div className="card"><div className="skeleton skeleton-row" /></div>;
  if (!insight) return <div className="empty-state"><div className="empty-state-title">Insight not found</div></div>;
  return (
    <div>
      <button className="back-btn" onClick={() => navigate(-1)}>← Back</button>
      <div className="page-header"><div><h1 className="page-title">{insight.title}</h1><p className="page-subtitle">{insight.insight_type} insight</p></div></div>
      <div className="detail-grid">
        <div className="card">
          <div className="detail-section"><h3 className="detail-section-title">Details</h3>
            <div className="detail-row"><span className="detail-label">Type</span><span className="detail-value"><span className="tag">{insight.insight_type}</span></span></div>
            <div className="detail-row"><span className="detail-label">Severity</span><span className="detail-value"><span className={`status-pill severity-${insight.severity}`}>{insight.severity}</span></span></div>
            <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><select className="input" value={insight.status} onChange={(e) => handleStatusChange(e.target.value as InsightStatus)}>{INSIGHT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}</select></span></div>
            <div className="detail-row"><span className="detail-label">Confidence</span><span className="detail-value">{(insight.confidence_score * 100).toFixed(0)}%</span></div>
            <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{new Date(insight.created_at).toLocaleString()}</span></div>
          </div>
          <div className="detail-section" style={{ marginTop: '24px' }}><h3 className="detail-section-title">Description</h3><p style={{ color: 'var(--text-secondary)', lineHeight: '1.6' }}>{insight.description}</p></div>
          {insight.recommendations.length > 0 && (<div className="detail-section" style={{ marginTop: '24px' }}><h3 className="detail-section-title">Recommendations</h3><ul style={{ paddingLeft: '20px', color: 'var(--text-secondary)' }}>{insight.recommendations.map((r, i) => <li key={i} style={{ marginBottom: '8px' }}>{r}</li>)}</ul></div>)}
        </div>
        <div className="card">
          {insight.data_points && (<div className="detail-section"><h3 className="detail-section-title">Data Points</h3><div className="json-viewer">{JSON.stringify(insight.data_points, null, 2)}</div></div>)}
          <div className="detail-section" style={{ marginTop: '24px' }}><h3 className="detail-section-title">Notes</h3><textarea className="form-input form-textarea" defaultValue={insight.notes || ''} onBlur={(e) => handleNotesBlur(e.target.value)} placeholder="Add notes..." /></div>
        </div>
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}