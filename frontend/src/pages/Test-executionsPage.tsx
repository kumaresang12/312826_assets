import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_test_executions, get_test_execution, create_test_execution, delete_test_execution } from '../api-client';
import type { TestExecution, TestExecutionCreate, TestExecutionListParams } from '../types';
import { FRAMEWORK_OPTIONS, EXECUTION_RESULT_OPTIONS, BROWSER_OPTIONS, EXECUTION_MODE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TestExecutionsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [items, setItems] = useState<TestExecution[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<TestExecution | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<TestExecutionCreate>({ test_case_id: '', framework: 'selenium', result: 'passed', browser: 'chrome', execution_mode: 'headless', duration_ms: 0, executed_at: new Date().toISOString() });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [filters, setFilters] = useState<TestExecutionListParams>({});
  const loadData = async (p: number = page) => {
    setLoading(true);
    try {
      const res = await get_test_executions({ ...filters, page: p, page_size: 20 });
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast('error', (e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadDetail = async (itemId: string) => {
    setDetailLoading(true);
    try {
      const data = await get_test_execution(itemId);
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
      await create_test_execution(form);
      showToast('success', 'Execution recorded');
      setModalOpen(false);
      loadData(1);
    } catch (e) {
      showToast('error', (e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (item: TestExecution) => {
    if (!window.confirm(`Delete this execution?`)) return;
    try {
      await delete_test_execution(item.id);
      showToast('success', 'Execution deleted');
      loadData();
      if (id === item.id) navigate('/test-executions');
    } catch (e) {
      showToast('error', (e as Error).message);
    }
  };
  const columns: Column<TestExecution>[] = [
    { key: 'test_case_id', header: 'Test Case', render: (v) => String(v).slice(0, 8) + '...' },
    { key: 'framework', header: 'Framework', render: (v) => <span style={{ textTransform: 'capitalize' }}>{String(v)}</span> },
    { key: 'browser', header: 'Browser', render: (v) => <span style={{ textTransform: 'capitalize' }}>{String(v)}</span> },
    { key: 'result', header: 'Result', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'duration_ms', header: 'Duration', render: (v) => `${Number(v)}ms` },
    { key: 'executed_at', header: 'Executed', render: (v) => new Date(String(v)).toLocaleString() },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell" onClick={e => e.stopPropagation()}>
          <button className="action-btn" onClick={() => navigate(`/test-executions/${row.id}`)} title="View">👁</button>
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
                <div className="detail-title">Test Execution Details</div>
                <div className="detail-meta">
                  <span className={`pill pill-${detail.result}`}>{detail.result}</span>
                  <span style={{ textTransform: 'capitalize' }}>{detail.framework}</span>
                </div>
              </div>
              <button className="btn btn-secondary" onClick={() => navigate('/test-executions')}>← Back</button>
            </div>
            <div className="card">
              <div className="card-body">
                <div className="detail-section">
                  <div className="detail-section-title">Execution Info</div>
                  <div className="detail-grid">
                    <div className="detail-item"><label>Test Case ID</label><div className="detail-item-value">{detail.test_case_id}</div></div>
                    <div className="detail-item"><label>Framework</label><div className="detail-item-value" style={{ textTransform: 'capitalize' }}>{detail.framework}</div></div>
                    <div className="detail-item"><label>Browser</label><div className="detail-item-value" style={{ textTransform: 'capitalize' }}>{detail.browser}</div></div>
                    <div className="detail-item"><label>Mode</label><div className="detail-item-value" style={{ textTransform: 'capitalize' }}>{detail.execution_mode}</div></div>
                    <div className="detail-item"><label>Duration</label><div className="detail-item-value">{detail.duration_ms}ms</div></div>
                    <div className="detail-item"><label>Executed By</label><div className="detail-item-value">{detail.executed_by || '-'}</div></div>
                    <div className="detail-item"><label>Executed At</label><div className="detail-item-value">{new Date(detail.executed_at).toLocaleString()}</div></div>
                  </div>
                </div>
                {detail.error_message && (
                  <div className="detail-section">
                    <div className="detail-section-title">Error Message</div>
                    <div className="detail-content" style={{ color: 'var(--error)' }}>{detail.error_message}</div>
                  </div>
                )}
                {detail.stack_trace && (
                  <div className="detail-section">
                    <div className="detail-section-title">Stack Trace</div>
                    <div className="detail-content" style={{ maxHeight: '300px', overflow: 'auto' }}>{detail.stack_trace}</div>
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
          <h1 className="page-title">Test Executions</h1>
          <p className="page-subtitle">{total} executions found</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>+ Record Execution</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Framework</label>
          <select className="form-select" value={filters.framework || ''} onChange={e => setFilters({ ...filters, framework: e.target.value as typeof filters.framework || undefined })}>
            <option value="">All</option>
            {FRAMEWORK_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Result</label>
          <select className="form-select" value={filters.result || ''} onChange={e => setFilters({ ...filters, result: e.target.value as typeof filters.result || undefined })}>
            <option value="">All</option>
            {EXECUTION_RESULT_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Browser</label>
          <select className="form-select" value={filters.browser || ''} onChange={e => setFilters({ ...filters, browser: e.target.value as typeof filters.browser || undefined })}>
            <option value="">All</option>
            {BROWSER_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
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
              <h3 className="modal-title">Record Execution</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Test Case ID <span className="required">*</span></label>
                <input className="form-input" placeholder="UUID" value={form.test_case_id} onChange={e => setForm({ ...form, test_case_id: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Framework <span className="required">*</span></label>
                  <select className="form-select" value={form.framework} onChange={e => setForm({ ...form, framework: e.target.value as typeof form.framework })}>
                    {FRAMEWORK_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Result <span className="required">*</span></label>
                  <select className="form-select" value={form.result} onChange={e => setForm({ ...form, result: e.target.value as typeof form.result })}>
                    {EXECUTION_RESULT_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Browser <span className="required">*</span></label>
                  <select className="form-select" value={form.browser} onChange={e => setForm({ ...form, browser: e.target.value as typeof form.browser })}>
                    {BROWSER_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Mode <span className="required">*</span></label>
                  <select className="form-select" value={form.execution_mode} onChange={e => setForm({ ...form, execution_mode: e.target.value as typeof form.execution_mode })}>
                    {EXECUTION_MODE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Duration (ms) <span className="required">*</span></label>
                  <input className="form-input" type="number" min="0" value={form.duration_ms} onChange={e => setForm({ ...form, duration_ms: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label>Executed At <span className="required">*</span></label>
                  <input className="form-input" type="datetime-local" value={form.executed_at.slice(0, 16)} onChange={e => setForm({ ...form, executed_at: new Date(e.target.value).toISOString() })} />
                </div>
              </div>
              <div className="form-group">
                <label>Error Message</label>
                <textarea className="form-textarea" value={form.error_message || ''} onChange={e => setForm({ ...form, error_message: e.target.value })} />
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