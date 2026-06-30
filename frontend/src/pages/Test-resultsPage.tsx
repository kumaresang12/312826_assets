import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_test_results, create_test_result, delete_test_result, list_utilities, list_migration_jobs } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { TestResultResponse, TestResultCreate, TestResultListParams, UtilityResponse, MigrationJobResponse } from '../types';

export default function TestResultsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState<TestResultResponse[]>([]);
  const [utilities, setUtilities] = useState<UtilityResponse[]>([]);
  const [jobs, setJobs] = useState<MigrationJobResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [detailItem, setDetailItem] = useState<TestResultResponse | null>(null);
  const [filters, setFilters] = useState<TestResultListParams>({
    job_id: searchParams.get('job_id') || undefined,
    utility_id: searchParams.get('utility_id') || undefined,
    passed: searchParams.get('passed') === 'true' ? true : searchParams.get('passed') === 'false' ? false : undefined,
    page: 1,
    page_size: 20
  });
  const [form, setForm] = useState<TestResultCreate>({
    job_id: '',
    test_name: '',
    test_command: '',
    passed: false,
    cpp_output: '',
    python_output: '',
    cpp_exit_code: undefined,
    python_exit_code: undefined,
    execution_time_ms: undefined,
    diff_details: ''
  });

  const loadData = async (params: TestResultListParams) => {
    setLoading(true);
    try {
      const [resultsRes, utilRes, jobsRes] = await Promise.all([
        list_test_results(params),
        list_utilities({ page_size: 100 }),
        list_migration_jobs({ page_size: 100 })
      ]);
      setItems(resultsRes.items);
      setTotal(resultsRes.total);
      setPage(resultsRes.page);
      setTotalPages(resultsRes.total_pages);
      setUtilities(utilRes.items);
      setJobs(jobsRes.items);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleFilterChange = (key: keyof TestResultListParams, value: string) => {
    let parsed: string | boolean | undefined = value || undefined;
    if (key === 'passed' && value) parsed = value === 'true';
    const newFilters = { ...filters, [key]: parsed, page: 1 };
    setFilters(newFilters);
    const params = new URLSearchParams();
    if (newFilters.job_id) params.set('job_id', newFilters.job_id);
    if (newFilters.utility_id) params.set('utility_id', newFilters.utility_id);
    if (newFilters.passed !== undefined) params.set('passed', String(newFilters.passed));
    setSearchParams(params);
  };

  const openCreate = () => {
    setForm({
      job_id: jobs[0]?.id || '',
      test_name: '',
      test_command: '',
      passed: false,
      cpp_output: '',
      python_output: '',
      cpp_exit_code: undefined,
      python_exit_code: undefined,
      execution_time_ms: undefined,
      diff_details: ''
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      const payload: TestResultCreate = {
        job_id: form.job_id,
        test_name: form.test_name,
        passed: form.passed
      };
      if (form.test_command) payload.test_command = form.test_command;
      if (form.cpp_output) payload.cpp_output = form.cpp_output;
      if (form.python_output) payload.python_output = form.python_output;
      if (form.cpp_exit_code !== undefined) payload.cpp_exit_code = form.cpp_exit_code;
      if (form.python_exit_code !== undefined) payload.python_exit_code = form.python_exit_code;
      if (form.execution_time_ms !== undefined) payload.execution_time_ms = form.execution_time_ms;
      if (form.diff_details) payload.diff_details = form.diff_details;
      await create_test_result(payload);
      setToast('Test result created');
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this test result?')) return;
    try {
      await delete_test_result(id);
      setToast('Test result deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  const columns: Column<TestResultResponse>[] = [
    { key: 'test_name', header: 'Test Name' },
    { key: 'utility_name', header: 'Utility', render: (v) => v || '-' },
    { key: 'passed', header: 'Result', render: (v) => v ? <span className="icon-check" style={{ fontSize: '1.25rem' }}>✓</span> : <span className="icon-x" style={{ fontSize: '1.25rem' }}>✗</span> },
    { key: 'cpp_exit_code', header: 'C++ Exit', render: (v) => v !== null && v !== undefined ? v : '-' },
    { key: 'python_exit_code', header: 'Py Exit', render: (v) => v !== null && v !== undefined ? v : '-' },
    { key: 'execution_time_ms', header: 'Time (ms)', render: (v) => v !== null && v !== undefined ? v : '-' },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn btn-icon btn-sm" onClick={() => setDetailItem(row)} title="View">👁️</button>
        <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Results</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Result</button>
      </div>
      <div className="filters">
        <select className="filter-select" value={filters.job_id || ''} onChange={e => handleFilterChange('job_id', e.target.value)}>
          <option value="">All Jobs</option>
          {jobs.map(j => <option key={j.id} value={j.id}>{j.job_number}</option>)}
        </select>
        <select className="filter-select" value={filters.utility_id || ''} onChange={e => handleFilterChange('utility_id', e.target.value)}>
          <option value="">All Utilities</option>
          {utilities.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
        <select className="filter-select" value={filters.passed === undefined ? '' : String(filters.passed)} onChange={e => handleFilterChange('passed', e.target.value)}>
          <option value="">All Results</option>
          <option value="true">Passed</option>
          <option value="false">Failed</option>
        </select>
      </div>
      {error && <div className="card"><div className="card-body" style={{ color: 'var(--color-danger)' }}>Error: {error}</div></div>}
      {loading ? <div className="loading"><div className="spinner"></div>Loading...</div> : (
        <div className="card">
          <DataTable data={items} columns={columns} keyField="id" />
          {totalPages > 1 && (
            <div className="pagination" style={{ padding: '1rem 1.5rem' }}>
              <span className="pagination-info">Showing {items.length} of {total} results</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
                <span style={{ padding: '0 1rem' }}>Page {page} of {totalPages}</span>
                <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
              </div>
            </div>
          )}
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Test Result</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Job *</label>
                <select className="form-select" value={form.job_id} onChange={e => setForm({ ...form, job_id: e.target.value })}>
                  <option value="">Select a job</option>
                  {jobs.map(j => <option key={j.id} value={j.id}>{j.job_number} - {j.utility_name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Test Name *</label>
                <input className="form-input" value={form.test_name} onChange={e => setForm({ ...form, test_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Test Command</label>
                <input className="form-input" value={form.test_command} onChange={e => setForm({ ...form, test_command: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.passed} onChange={e => setForm({ ...form, passed: e.target.checked })} />
                  <span>Passed</span>
                </label>
              </div>
              <div className="form-group">
                <label className="form-label">C++ Output</label>
                <textarea className="form-textarea" value={form.cpp_output} onChange={e => setForm({ ...form, cpp_output: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Python Output</label>
                <textarea className="form-textarea" value={form.python_output} onChange={e => setForm({ ...form, python_output: e.target.value })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">C++ Exit Code (0-255)</label>
                  <input type="number" className="form-input" min={0} max={255} value={form.cpp_exit_code ?? ''} onChange={e => setForm({ ...form, cpp_exit_code: e.target.value ? parseInt(e.target.value) : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Python Exit Code (0-255)</label>
                  <input type="number" className="form-input" min={0} max={255} value={form.python_exit_code ?? ''} onChange={e => setForm({ ...form, python_exit_code: e.target.value ? parseInt(e.target.value) : undefined })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Execution Time (ms)</label>
                <input type="number" className="form-input" min={0} value={form.execution_time_ms ?? ''} onChange={e => setForm({ ...form, execution_time_ms: e.target.value ? parseInt(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Diff Details</label>
                <textarea className="form-textarea" value={form.diff_details} onChange={e => setForm({ ...form, diff_details: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>Create</button>
            </div>
          </div>
        </div>
      )}
      {detailItem && (
        <div className="modal-overlay" onClick={() => setDetailItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '700px' }}>
            <div className="modal-header">
              <h3 className="modal-title">Test Result Details</h3>
              <button className="modal-close" onClick={() => setDetailItem(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="detail-grid">
                <div className="detail-item"><div className="detail-label">Test Name</div><div className="detail-value">{detailItem.test_name}</div></div>
                <div className="detail-item"><div className="detail-label">Result</div><div className="detail-value">{detailItem.passed ? <span style={{ color: 'var(--color-success)' }}>✓ Passed</span> : <span style={{ color: 'var(--color-danger)' }}>✗ Failed</span>}</div></div>
                <div className="detail-item"><div className="detail-label">Utility</div><div className="detail-value">{detailItem.utility_name || '-'}</div></div>
                <div className="detail-item"><div className="detail-label">Execution Time</div><div className="detail-value">{detailItem.execution_time_ms !== null ? `${detailItem.execution_time_ms} ms` : '-'}</div></div>
                <div className="detail-item"><div className="detail-label">C++ Exit Code</div><div className="detail-value">{detailItem.cpp_exit_code ?? '-'}</div></div>
                <div className="detail-item"><div className="detail-label">Python Exit Code</div><div className="detail-value">{detailItem.python_exit_code ?? '-'}</div></div>
                <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Test Command</div><div className="detail-value"><code>{detailItem.test_command || '-'}</code></div></div>
                <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">C++ Output</div><div className="detail-value"><pre style={{ whiteSpace: 'pre-wrap', fontSize: '0.8rem', maxHeight: '120px', overflow: 'auto', background: 'var(--color-bg)', padding: '0.5rem', borderRadius: '4px' }}>{detailItem.cpp_output || '-'}</pre></div></div>
                <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Python Output</div><div className="detail-value"><pre style={{ whiteSpace: 'pre-wrap', fontSize: '0.8rem', maxHeight: '120px', overflow: 'auto', background: 'var(--color-bg)', padding: '0.5rem', borderRadius: '4px' }}>{detailItem.python_output || '-'}</pre></div></div>
                {detailItem.diff_details && <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Diff Details</div><div className="detail-value"><pre style={{ whiteSpace: 'pre-wrap', fontSize: '0.8rem', maxHeight: '120px', overflow: 'auto', background: '#fee2e2', padding: '0.5rem', borderRadius: '4px' }}>{detailItem.diff_details}</pre></div></div>}
                <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDate(detailItem.created_at)}</div></div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setDetailItem(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'error' : ''}`}>{toast}</div>}
    </div>
  );
}