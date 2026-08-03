import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_test_runs, list_applications, create_test_run, update_test_run, delete_test_run } from '../api-client';
import type { TestRunResponse, TestRunCreate, TestRunUpdate, TestRunListParams, TestType, TestResult, ApplicationResponse } from '../types';
import { TEST_TYPE_OPTIONS, TEST_RESULT_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';

export default function TestRunsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<TestRunResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<TestRunListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<TestRunResponse | null>(null);
  const [form, setForm] = useState<TestRunCreate>({ application_id: '', test_type: 'unit' });

  const loadData = async (params: TestRunListParams) => {
    setLoading(true);
    try {
      const res = await list_test_runs(params);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadApplications = async () => {
    try {
      const res = await list_applications({ page_size: 100 });
      setApplications(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadApplications();
  }, []);

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ application_id: applications[0]?.id || '', test_type: 'unit', total_tests: 0, passed_tests: 0, failed_tests: 0, result: 'running' });
    setShowModal(true);
  };

  const openEdit = (item: TestRunResponse) => {
    setEditItem(item);
    setForm({
      application_id: item.application_id,
      test_type: item.test_type,
      run_date: item.run_date,
      total_tests: item.total_tests,
      passed_tests: item.passed_tests,
      failed_tests: item.failed_tests,
      coverage_percentage: item.coverage_percentage,
      result: item.result,
      notes: item.notes,
    });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updateData: TestRunUpdate = {
          total_tests: form.total_tests,
          passed_tests: form.passed_tests,
          failed_tests: form.failed_tests,
          coverage_percentage: form.coverage_percentage,
          result: form.result,
          notes: form.notes,
        };
        const updated = await update_test_run(editItem.id, updateData);
        setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
        showToast('Test run updated', 'success');
      } else {
        const created = await create_test_run(form);
        setItems((prev) => [...prev, created]);
        setTotal((t) => t + 1);
        showToast('Test run created', 'success');
      }
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this item?')) return;
    try {
      await delete_test_run(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
      setTotal((t) => t - 1);
      showToast('Test run deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const resultColors: Record<string, string> = { passed: 'pill-green', failed: 'pill-red', running: 'pill-blue' };

  const columns: Column<TestRunResponse>[] = [
    { key: 'application_name', header: 'Application' },
    { key: 'test_type', header: 'Type', render: (v) => String(v).toUpperCase() },
    { key: 'run_date', header: 'Run Date', render: (v) => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'total_tests', header: 'Total' },
    { key: 'passed_tests', header: 'Passed' },
    { key: 'failed_tests', header: 'Failed' },
    { key: 'coverage_percentage', header: 'Coverage', render: (v) => v !== undefined ? `${v}%` : '-' },
    { key: 'result', header: 'Result', render: (v, row) => <span className={`pill ${resultColors[row.result]}`}>{row.result}</span> },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Runs ({total})</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Test Run</button>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.application_id ?? ''} onChange={(e) => setFilters((f) => ({ ...f, application_id: e.target.value || undefined }))}>
          <option value="">All Applications</option>
          {applications.map((a) => (<option key={a.id} value={a.id}>{a.name}</option>))}
        </select>
        <select className="filter-select" value={filters.test_type ?? ''} onChange={(e) => setFilters((f) => ({ ...f, test_type: (e.target.value as TestType) || undefined }))}>
          <option value="">All Types</option>
          {TEST_TYPE_OPTIONS.map((t) => (<option key={t} value={t}>{t.toUpperCase()}</option>))}
        </select>
        <select className="filter-select" value={filters.result ?? ''} onChange={(e) => setFilters((f) => ({ ...f, result: (e.target.value as TestResult) || undefined }))}>
          <option value="">All Results</option>
          {TEST_RESULT_OPTIONS.map((r) => (<option key={r} value={r}>{r}</option>))}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : (
          <DataTable<TestRunResponse>
            data={items}
            columns={columns}
            onRowClick={(row) => navigate(`/test-runs/${row.id}`)}
            actions={(row) => (
              <>
                <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </>
            )}
          />
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Test Run' : 'Add Test Run'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              {!editItem && (
                <>
                  <div className="form-group">
                    <label className="form-label required">Application</label>
                    <select className="form-select" value={form.application_id} onChange={(e) => setForm({ ...form, application_id: e.target.value })}>
                      <option value="">Select application</option>
                      {applications.map((a) => (<option key={a.id} value={a.id}>{a.name}</option>))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Test Type</label>
                    <select className="form-select" value={form.test_type} onChange={(e) => setForm({ ...form, test_type: e.target.value as TestType })}>
                      {TEST_TYPE_OPTIONS.map((t) => (<option key={t} value={t}>{t.toUpperCase()}</option>))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Run Date</label>
                    <input className="form-input" type="datetime-local" value={form.run_date?.slice(0, 16) || ''} onChange={(e) => setForm({ ...form, run_date: e.target.value ? new Date(e.target.value).toISOString() : undefined })} />
                  </div>
                </>
              )}
              <div className="form-group">
                <label className="form-label required">Total Tests</label>
                <input className="form-input" type="number" min="0" value={form.total_tests ?? 0} onChange={(e) => setForm({ ...form, total_tests: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Passed Tests</label>
                <input className="form-input" type="number" min="0" value={form.passed_tests ?? 0} onChange={(e) => setForm({ ...form, passed_tests: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Failed Tests</label>
                <input className="form-input" type="number" min="0" value={form.failed_tests ?? 0} onChange={(e) => setForm({ ...form, failed_tests: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Coverage (%)</label>
                <input className="form-input" type="number" min="0" max="100" step="0.1" value={form.coverage_percentage ?? ''} onChange={(e) => setForm({ ...form, coverage_percentage: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Result</label>
                <select className="form-select" value={form.result || 'running'} onChange={(e) => setForm({ ...form, result: e.target.value as TestResult })}>
                  {TEST_RESULT_OPTIONS.map((r) => (<option key={r} value={r}>{r}</option>))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}