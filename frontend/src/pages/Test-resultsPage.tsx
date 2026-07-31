import { useState, useEffect } from 'react';
import { list_test_results, create_test_result } from '../api-client';
import type { TestResult, TestResultListParams, TestResultCreate } from '../types';
import { TEST_RESULT_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TestResultsPage() {
  const [items, setItems] = useState<TestResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestResultListParams>({});
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState<TestResultCreate>({ work_order_id: '', serial_number: '', voltage: 0, current: 0, resistance: 0, operator_id: '' });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try { const res = await list_test_results(filters); setItems(res.items); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const resultPill = (r: string) => {
    const cls = r === 'pass' ? 'pill-green' : r === 'fail' ? 'pill-red' : 'pill-yellow';
    return <span className={`pill ${cls}`}>{r}</span>;
  };
  const columns: Column<TestResult>[] = [
    { key: 'serial_number', header: 'Serial Number' },
    { key: 'voltage', header: 'Voltage' },
    { key: 'current', header: 'Current' },
    { key: 'resistance', header: 'Resistance' },
    { key: 'result', header: 'Result', render: (v) => resultPill(String(v)) },
    { key: 'operator_id', header: 'Operator' },
    { key: 'tested_at', header: 'Tested At', render: (v) => new Date(String(v)).toLocaleString() },
  ];
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_test_result(form);
      setShowCreate(false);
      setForm({ work_order_id: '', serial_number: '', voltage: 0, current: 0, resistance: 0, operator_id: '' });
      setToast('Test result created');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  return (
    <div>
      <div className="page-header flex-between">
        <div><h1 className="page-title">Test Results</h1><p className="page-subtitle">View all test results</p></div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ New Result</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Result</label>
          <select value={filters.result || ''} onChange={(e) => setFilters({ ...filters, result: e.target.value || undefined })}>
            <option value="">All</option>
            {TEST_RESULT_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Serial Number</label>
          <input type="text" value={filters.serial_number || ''} onChange={(e) => setFilters({ ...filters, serial_number: e.target.value || undefined })} placeholder="Search serial..." />
        </div>
      </div>
      {error && <div className="card" style={{ color: 'var(--danger)' }}>{error}</div>}
      {loading ? <div className="loading">Loading...</div> : <div className="card"><DataTable<TestResult> data={items} columns={columns} keyField="id" /></div>}
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">New Test Result</span><button className="modal-close" onClick={() => setShowCreate(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Work Order ID <span className="form-required">*</span></label><input className="form-input" value={form.work_order_id} onChange={(e) => setForm({ ...form, work_order_id: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Serial Number <span className="form-required">*</span></label><input className="form-input" value={form.serial_number} onChange={(e) => setForm({ ...form, serial_number: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Voltage <span className="form-required">*</span></label><input type="number" step="0.01" className="form-input" value={form.voltage} onChange={(e) => setForm({ ...form, voltage: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="form-label">Current <span className="form-required">*</span></label><input type="number" step="0.01" className="form-input" value={form.current} onChange={(e) => setForm({ ...form, current: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="form-label">Resistance <span className="form-required">*</span></label><input type="number" step="0.01" className="form-input" value={form.resistance} onChange={(e) => setForm({ ...form, resistance: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="form-label">Operator ID <span className="form-required">*</span></label><input className="form-input" value={form.operator_id} onChange={(e) => setForm({ ...form, operator_id: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button><button className="btn btn-primary" disabled={submitting} onClick={handleCreate}>{submitting ? 'Creating...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}