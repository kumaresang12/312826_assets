import { useState, useEffect } from 'react';
import { list_credit_scores, fetch_credit_score } from '../api-client';
import type { CreditScoreResponse, CreditScoreListParams, CreditScoreFetchRequest } from '../types';
import { BUREAU_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function CreditScoresPage() {
  const [scores, setScores] = useState<CreditScoreResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<CreditScoreListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<CreditScoreFetchRequest>({ customer_id: '', bureau: 'CIBIL' });
  const load = async () => {
    setLoading(true);
    try {
      const res = await list_credit_scores(filters);
      setScores(res.items);
      setTotalPages(res.pagination.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [filters]);
  const handleFetch = async () => {
    try {
      await fetch_credit_score(form);
      setShowModal(false);
      setToast('Credit score fetched');
      load();
    } catch (e) { setToast((e as Error).message); }
  };
  const getScoreBadge = (band: string) => {
    const map: Record<string, string> = { EXCELLENT: 'badge-success', GOOD: 'badge-success', FAIR: 'badge-warning', POOR: 'badge-danger', VERY_POOR: 'badge-danger' };
    return map[band] || 'badge-default';
  };
  const columns: Column<CreditScoreResponse>[] = [
    { key: 'customer_id', header: 'Customer', render: v => String(v).slice(0, 8) + '...' },
    { key: 'bureau', header: 'Bureau', render: v => <span className="badge badge-info">{String(v)}</span> },
    { key: 'score', header: 'Score' },
    { key: 'score_band', header: 'Band', render: v => <span className={`badge ${getScoreBadge(String(v))}`}>{String(v)}</span> },
    { key: 'active_accounts', header: 'Active Accounts' },
    { key: 'overdue_accounts', header: 'Overdue' },
    { key: 'fetched_at', header: 'Fetched', render: v => new Date(String(v)).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Credit Scores</h1><p className="page-subtitle">Bureau credit reports</p></div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Fetch Score</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group"><label>Bureau</label><select className="filter-select" value={filters.bureau || ''} onChange={e => setFilters({ ...filters, bureau: e.target.value as CreditScoreListParams['bureau'] || undefined, page: 1 })}><option value="">All</option>{BUREAU_OPTIONS.map(b => <option key={b} value={b}>{b}</option>)}</select></div>
      </div>
      <div className="card">
        {loading ? <div className="loading"><div className="spinner"></div></div> : <DataTable data={scores} columns={columns} />}
        <div className="pagination">
          <div className="pagination-info">Page {filters.page} of {totalPages}</div>
          <div className="pagination-buttons">
            <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
            <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Fetch Credit Score</h3><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Customer ID</label><input className="form-input" value={form.customer_id} onChange={e => setForm({ ...form, customer_id: e.target.value })} placeholder="UUID" /></div>
              <div className="form-group"><label className="form-label required">Bureau</label><select className="form-select" value={form.bureau} onChange={e => setForm({ ...form, bureau: e.target.value as CreditScoreFetchRequest['bureau'] })}>{BUREAU_OPTIONS.map(b => <option key={b} value={b}>{b}</option>)}</select></div>
              <div className="form-actions"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleFetch}>Fetch</button></div>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}