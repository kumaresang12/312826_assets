import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_parity_validations, get_parity_validation, create_parity_validation, delete_parity_validation, get_parity_summary } from '../api-client';
import type { ParityValidation, ParityValidationCreate, ParityValidationListParams, ParitySummaryResponse } from '../types';
import { VALIDATION_RESULT_OPTIONS, EXECUTION_RESULT_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ParityValidationsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [items, setItems] = useState<ParityValidation[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<ParityValidation | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [summary, setSummary] = useState<ParitySummaryResponse | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ParityValidationCreate>({
    test_case_id: '', playwright_execution_id: '', selenium_execution_id: '',
    validation_result: 'pending', playwright_result: 'passed', selenium_result: 'passed',
    playwright_duration_ms: 0, selenium_duration_ms: 0, validated_at: new Date().toISOString()
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [filters, setFilters] = useState<ParityValidationListParams>({});
  const loadData = async (p: number = page) => {
    setLoading(true);
    try {
      const [res, sum] = await Promise.all([
        get_parity_validations({ ...filters, page: p, page_size: 20 }),
        get_parity_summary()
      ]);
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
      setSummary(sum);
    } catch (e) {
      showToast('error', (e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadDetail = async (itemId: string) => {
    setDetailLoading(true);
    try {
      const data = await get_parity_validation(itemId);
      setDetail(data);
    } catch (e) {
      showToast('error', (e as Error).message);
    } finally {
      setDetailLoading(false);
    }
  };
  useEffect(() => { loadData(1); }, [filters]);
  useEffect(() => { if (id) { loadDetail(id); } else { setDetail(null); } }, [id]);
  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_parity_validation(form);
      showToast('success', 'Validation recorded');
      setModalOpen(false);
      loadData(1);
    } catch (e) {
      showToast('error', (e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (item: ParityValidation) => {
    if (!window.confirm(`Delete this validation?`)) return;
    try {
      await delete_parity_validation(item.id);
      showToast('success', 'Validation deleted');
      loadData();
      if (id === item.id) navigate('/parity-validations');
    } catch (e) {
      showToast('error', (e as Error).message);
    }
  };
  const columns: Column<ParityValidation>[] = [
    { key: 'test_case_id', header: 'Test Case', render: (v) => String(v).slice(0, 8) + '...' },
    { key: 'validation_result', header: 'Result', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'playwright_result', header: 'Playwright', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'selenium_result', header: 'Selenium', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'execution_time_diff_percent', header: 'Time Diff', render: (v) => `${Number(v).toFixed(1)}%` },
    { key: 'validated_at', header: 'Validated', render: (v) => new Date(String(v)).toLocaleDateString() },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell" onClick={e => e.stopPropagation()}>
          <button className="action-btn" onClick={() => navigate(`/parity-validations/${row.id}`)} title="View">👁</button>
          <button className="action-btn delete" onClick={() => handleDelete(row)} title="Delete">🗑</button>
        </div>
      )
    },
  ];
  if (id && detail) {
    return (
      <div className="detail-page">
        {detailLoading ? <div className="loading-skeleton" style={{ height: '400px' }} /> : (
          <>
            <div className="detail-header">
              <div>
                <div className="detail-title">Parity Validation</div>
                <div className="detail-meta">
                  <span className={`pill pill-${detail.validation_result}`}>{detail.validation_result}</span>
                </div>
              </div>
              <button className="btn btn-secondary" onClick={() => navigate('/parity-validations')}>← Back</button>
            </div>
            <div className="card">
              <div className="card-body">
                <div className="detail-section">
                  <div className="detail-section-title">Comparison</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                    <div className="card" style={{ background: 'var(--bg-tertiary)' }}>
                      <div className="card-header"><h3 className="card-title">Playwright</h3></div>
                      <div className="card-body">
                        <div className="detail-item"><label>Result</label><span className={`pill pill-${detail.playwright_result}`}>{detail.playwright_result}</span></div>
                        <div className="detail-item" style={{ marginTop: '12px' }}><label>Duration</label><div className="detail-item-value">{detail.playwright_duration_ms}ms</div></div>
                      </div>
                    </div>
                    <div className="card" style={{ background: 'var(--bg-tertiary)' }}>
                      <div className="card-header"><h3 className="card-title">Selenium</h3></div>
                      <div className="card-body">
                        <div className="detail-item"><label>Result</label><span className={`pill pill-${detail.selenium_result}`}>{detail.selenium_result}</span></div>
                        <div className="detail-item" style={{ marginTop: '12px' }}><label>Duration</label><div className="detail-item-value">{detail.selenium_duration_ms}ms</div></div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="detail-section">
                  <div className="detail-section-title">Details</div>
                  <div className="detail-grid">
                    <div className="detail-item"><label>Time Difference</label><div className="detail-item-value">{detail.execution_time_diff_percent.toFixed(2)}%</div></div>
                    <div className="detail-item"><label>Validated By</label><div className="detail-item-value">{detail.validated_by || '-'}</div></div>
                    <div className="detail-item"><label>Validated At</label><div className="detail-item-value">{new Date(detail.validated_at).toLocaleString()}</div></div>
                  </div>
                </div>
                {detail.mismatch_details && (
                  <div className="detail-section">
                    <div className="detail-section-title">Mismatch Details</div>
                    <div className="detail-content">{detail.mismatch_details}</div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
        {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Parity Validations</h1>
          <p className="page-subtitle">{total} validations found</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>+ Record Validation</button>
      </div>
      {summary && (
        <div className="stats-grid" style={{ marginBottom: '24px' }}>
          <div className="stat-card" style={{ cursor: 'default' }}>
            <div className="stat-value">{summary.parity_rate_percent?.toFixed(1) ?? 0}%</div>
            <div className="stat-label">Parity Rate</div>
          </div>
          <div className="stat-card" style={{ cursor: 'default' }}>
            <div className="stat-value" style={{ color: 'var(--success)' }}>{summary.match_count ?? 0}</div>
            <div className="stat-label">Matches</div>
          </div>
          <div className="stat-card" style={{ cursor: 'default' }}>
            <div className="stat-value" style={{ color: 'var(--error)' }}>{summary.mismatch_count ?? 0}</div>
            <div className="stat-label">Mismatches</div>
          </div>
          <div className="stat-card" style={{ cursor: 'default' }}>
            <div className="stat-value">{summary.avg_execution_time_diff_percent?.toFixed(1) ?? 0}%</div>
            <div className="stat-label">Avg Time Diff</div>
          </div>
        </div>
      )}
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Result</label>
          <select className="form-select" value={filters.validation_result || ''} onChange={e => setFilters({ ...filters, validation_result: e.target.value as typeof filters.validation_result || undefined })}>
            <option value="">All</option>
            {VALIDATION_RESULT_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Date From</label>
          <input className="form-input" type="date" value={filters.date_from || ''} onChange={e => setFilters({ ...filters, date_from: e.target.value })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input className="form-input" type="date" value={filters.date_to || ''} onChange={e => setFilters({ ...filters, date_to: e.target.value })} />
        </div>
        <div className="filter-actions">
          <button className="btn btn-ghost btn-sm" onClick={() => setFilters({})}>Clear</button>
        </div>
      </div>
      <DataTable data={items} columns={columns} loading={loading} />
      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">Showing {items.length} of {total}</div>
          <div className="pagination-controls">
            <button className="pagination-btn" onClick={() => loadData(page - 1)} disabled={page <= 1}>Prev</button>
            <button className="pagination-btn" onClick={() => loadData(page + 1)} disabled={page >= totalPages}>Next</button>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Record Validation</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Test Case ID <span className="required">*</span></label>
                <input className="form-input" placeholder="UUID" value={form.test_case_id} onChange={e => setForm({ ...form, test_case_id: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Playwright Execution ID <span className="required">*</span></label>
                  <input className="form-input" placeholder="UUID" value={form.playwright_execution_id} onChange={e => setForm({ ...form, playwright_execution_id: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Selenium Execution ID <span className="required">*</span></label>
                  <input className="form-input" placeholder="UUID" value={form.selenium_execution_id} onChange={e => setForm({ ...form, selenium_execution_id: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label>Validation Result <span className="required">*</span></label>
                <select className="form-select" value={form.validation_result} onChange={e => setForm({ ...form, validation_result: e.target.value as typeof form.validation_result })}>
                  {VALIDATION_RESULT_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Playwright Result <span className="required">*</span></label>
                  <select className="form-select" value={form.playwright_result} onChange={e => setForm({ ...form, playwright_result: e.target.value as typeof form.playwright_result })}>
                    {EXECUTION_RESULT_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Selenium Result <span className="required">*</span></label>
                  <select className="form-select" value={form.selenium_result} onChange={e => setForm({ ...form, selenium_result: e.target.value as typeof form.selenium_result })}>
                    {EXECUTION_RESULT_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Playwright Duration (ms) <span className="required">*</span></label>
                  <input className="form-input" type="number" min="0" value={form.playwright_duration_ms} onChange={e => setForm({ ...form, playwright_duration_ms: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label>Selenium Duration (ms) <span className="required">*</span></label>
                  <input className="form-input" type="number" min="0" value={form.selenium_duration_ms} onChange={e => setForm({ ...form, selenium_duration_ms: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-group">
                <label>Mismatch Details</label>
                <textarea className="form-textarea" value={form.mismatch_details || ''} onChange={e => setForm({ ...form, mismatch_details: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !form.test_case_id}>
                {saving ? 'Saving...' : 'Record'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}