import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_test_run, update_test_run } from '../api-client';
import type { TestRunResponse, TestRunUpdate, TestResult } from '../types';
import { TEST_RESULT_OPTIONS } from '../types';

export default function TestRunDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<TestRunResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<TestRunUpdate>({});
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_test_run(id);
      setItem(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const openEdit = () => {
    if (!item) return;
    setForm({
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
    if (!id) return;
    try {
      const updated = await update_test_run(id, form);
      setItem(updated);
      setShowModal(false);
      showToast('Test run updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const resultColors: Record<string, string> = { passed: 'pill-green', failed: 'pill-red', running: 'pill-blue' };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!item) return null;

  return (
    <div>
      <a className="back-link" onClick={() => navigate(-1)} style={{ cursor: 'pointer' }}>← Back</a>
      <div className="page-header">
        <h1 className="page-title">{item.application_name} - {item.test_type.toUpperCase()}</h1>
        <button className="btn btn-primary" onClick={openEdit}>Edit</button>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Application</div>
              <div className="detail-value">{item.application_name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Test Type</div>
              <div className="detail-value">{item.test_type.toUpperCase()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Run Date</div>
              <div className="detail-value">{item.run_date ? new Date(item.run_date).toLocaleString() : '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Result</div>
              <div className="detail-value"><span className={`pill ${resultColors[item.result]}`}>{item.result}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Total Tests</div>
              <div className="detail-value">{item.total_tests}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Passed Tests</div>
              <div className="detail-value">{item.passed_tests}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Failed Tests</div>
              <div className="detail-value">{item.failed_tests}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Coverage</div>
              <div className="detail-value">{item.coverage_percentage !== undefined ? `${item.coverage_percentage}%` : '-'}</div>
            </div>
            <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
              <div className="detail-label">Notes</div>
              <div className="detail-value">{item.notes || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(item.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{new Date(item.updated_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Test Run</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Total Tests</label>
                <input className="form-input" type="number" min="0" value={form.total_tests ?? 0} onChange={(e) => setForm({ ...form, total_tests: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Passed Tests</label>
                <input className="form-input" type="number" min="0" value={form.passed_tests ?? 0} onChange={(e) => setForm({ ...form, passed_tests: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Failed Tests</label>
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
              <button className="btn btn-primary" onClick={handleSubmit}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}