import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_insights, update_insight } from '../api-client';
import { InsightResponse, InsightListParams, INSIGHT_TYPE_OPTIONS, SEVERITY_OPTIONS, INSIGHT_STATUS_OPTIONS, InsightType, Severity, InsightStatus } from '../types';
export default function InsightsPage() {
  const navigate = useNavigate();
  const [insights, setInsights] = useState<InsightResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<InsightListParams>({ page: 1, page_size: 20 });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => { loadInsights(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadInsights = async () => { setLoading(true); try { const res = await list_insights(filters); setInsights(res.items); setTotal(res.total); } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); } finally { setLoading(false); } };
  const handleStatusChange = async (id: string, status: InsightStatus) => { try { await update_insight(id, { status }); setToast({ message: 'Status updated', type: 'success' }); loadInsights(); } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); } };
  const columns: Column<InsightResponse>[] = [
    { key: 'title', header: 'Title', render: (_, row) => <strong>{row.title}</strong> },
    { key: 'insight_type', header: 'Type', render: (v) => <span className="tag">{String(v)}</span> },
    { key: 'severity', header: 'Severity', render: (v) => <span className={`status-pill severity-${v}`}>{String(v)}</span> },
    { key: 'confidence_score', header: 'Confidence', render: (v) => `${((v as number) * 100).toFixed(0)}%` },
    { key: 'status', header: 'Status', render: (v, row) => (<select className="input" style={{ padding: '4px 8px', minWidth: '120px' }} value={String(v)} onChange={(e) => handleStatusChange(row.id, e.target.value as InsightStatus)} onClick={(e) => e.stopPropagation()}>{INSIGHT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}</select>) },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleString() },
    { key: 'id', header: 'Actions', render: (_, row) => (<div className="table-actions"><button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); navigate(`/insights/${row.id}`); }}>View</button></div>) },
  ];
  return (
    <div>
      <div className="page-header"><div><h1 className="page-title">Insights</h1><p className="page-subtitle">AI-generated insights and recommendations</p></div></div>
      <div className="card">
        <div className="filters-bar">
          <div className="filter-group"><label className="filter-label">Search</label><input className="input" placeholder="Search..." value={filters.search || ''} onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })} /></div>
          <div className="filter-group"><label className="filter-label">Type</label><select className="input" value={filters.insight_type || ''} onChange={(e) => setFilters({ ...filters, insight_type: e.target.value as InsightType || undefined, page: 1 })}><option value="">All Types</option>{INSIGHT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}</select></div>
          <div className="filter-group"><label className="filter-label">Severity</label><select className="input" value={filters.severity || ''} onChange={(e) => setFilters({ ...filters, severity: e.target.value as Severity || undefined, page: 1 })}><option value="">All Severities</option>{SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
          <div className="filter-group"><label className="filter-label">Status</label><select className="input" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as InsightStatus || undefined, page: 1 })}><option value="">All Status</option>{INSIGHT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
        </div>
        <DataTable data={insights} columns={columns} loading={loading} emptyMessage="No insights found" />
        {total > filters.page_size! && (<div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '20px' }}><button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button><span style={{ padding: '8px 16px', color: 'var(--text-secondary)' }}>Page {filters.page}</span><button className="btn btn-secondary btn-sm" disabled={filters.page! >= Math.ceil(total / filters.page_size!)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button></div>)}
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}