import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_insights, update_insight_status } from '../api-client';
import type { InsightResponse, InsightListParams } from '../types';
import { INSIGHT_TYPE_OPTIONS, INSIGHT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function InsightsPage() {
  const navigate = useNavigate();
  const [insights, setInsights] = useState<InsightResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<InsightListParams>({ page: 1, page_size: 20 });
  const [toast, setToast] = useState<string | null>(null);
  const loadInsights = async (params: InsightListParams) => {
    setLoading(true);
    try {
      const res = await list_insights(params);
      setInsights(res.items);
      setTotal(res.total);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadInsights(filters); }, [filters]);
  const handleStatusChange = async (id: string, status: string) => {
    try {
      await update_insight_status(id, { status: status as 'new' | 'reviewed' | 'actioned' | 'dismissed' });
      setToast('Status updated');
      loadInsights(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<InsightResponse>[] = [
    { key: 'title', header: 'Title', render: (_, row) => <span style={{ fontWeight: 500 }}>{row.title}</span> },
    { key: 'insight_type', header: 'Type', render: v => <span className="tag">{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className="inline-select" value={String(v)} onClick={e => e.stopPropagation()} onChange={e => handleStatusChange(row.id, e.target.value)}>
        {INSIGHT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() }
  ];
  return (
    <>
      <div className="page-header">
        <div><h1 className="page-title">Insights</h1><p className="page-subtitle">AI-generated insights from analyses</p></div>
      </div>
      <div className="filters">
        <div className="filter-group"><label className="filter-label">Type</label><select className="filter-input" value={filters.insight_type || ''} onChange={e => setFilters(f => ({ ...f, insight_type: e.target.value as InsightListParams['insight_type'], page: 1 }))}><option value="">All Types</option>{INSIGHT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Status</label><select className="filter-input" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as InsightListParams['status'], page: 1 }))}><option value="">All</option>{INSIGHT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
      </div>
      <div className="card">
        <DataTable data={insights} columns={columns} loading={loading} onRowClick={row => navigate(`/insights/${row.id}`)} emptyMessage="No insights found" />
        {total > 0 && <div className="pagination"><div className="pagination-info">Showing {insights.length} of {total}</div><div className="pagination-controls"><button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button><button className="pagination-btn" disabled={insights.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button></div></div>}
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </>
  );
}