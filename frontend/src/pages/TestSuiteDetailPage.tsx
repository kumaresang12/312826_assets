import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_test_suite, update_test_suite, delete_test_suite, list_components } from '../api-client';
import type { TestSuite, TestSuiteUpdate, TestType, TestStatus, Component } from '../types';
import { TEST_TYPE_OPTIONS, TEST_STATUS_OPTIONS } from '../types';

export default function TestSuiteDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<TestSuite | null>(null);
  const [components, setComponents] = useState<Component[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<TestSuiteUpdate>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [data, comps] = await Promise.all([get_test_suite(id), list_components({ page_size: 100 })]);
        setItem(data);
        setComponents(comps.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const openEdit = () => {
    if (!item) return;
    setForm({ name: item.name, description: item.description || '', type: item.type, status: item.status, component_id: item.component_id || undefined, test_count: item.test_count, passed_count: item.passed_count, failed_count: item.failed_count, coverage_percent: item.coverage_percent, file_path: item.file_path });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_test_suite(id, form);
      setItem(updated);
      setModalOpen(false);
      setToast('Test suite updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this test suite?')) return;
    try {
      await delete_test_suite(id);
      navigate('/test-suites');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!item) return <div className="error">Test suite not found</div>;

  const statusPillClass = { pending: 'pill-gray', passing: 'pill-green', failing: 'pill-red', skipped: 'pill-amber' }[item.status];
  const typeBadgeClass = { unit: 'badge-blue', integration: 'badge-purple', e2e: 'badge-indigo' }[item.type];
  const coverageClass = item.coverage_percent < 50 ? 'coverage-red' : item.coverage_percent < 80 ? 'coverage-amber' : 'coverage-green';

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{item.name}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Type</div><div className="detail-value"><span className={`badge ${typeBadgeClass}`}>{item.type}</span></div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${statusPillClass}`}>{item.status}</span></div></div>
          <div className="detail-item"><div className="detail-label">Component</div><div className="detail-value">{item.component_id ? <span className="link" onClick={() => navigate(`/components/${item.component_id}`)}>{item.component_name}</span> : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Test Count</div><div className="detail-value">{item.test_count}</div></div>
          <div className="detail-item"><div className="detail-label">Passed / Failed</div><div className="detail-value">{item.passed_count} / {item.failed_count}</div></div>
          <div className="detail-item"><div className="detail-label">Coverage</div><div className="detail-value"><div className="coverage-bar"><div className={`coverage-fill ${coverageClass}`} style={{ width: `${item.coverage_percent}%` }} /></div>{item.coverage_percent.toFixed(1)}%</div></div>
          <div className="detail-item"><div className="detail-label">File Path</div><div className="detail-value" style={{ wordBreak: 'break-all' }}>{item.file_path}</div></div>
          <div className="detail-item"><div className="detail-label">Last Run</div><div className="detail-value">{item.last_run_at ? new Date(item.last_run_at).toLocaleString() : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(item.created_at).toLocaleString()}</div></div>
        </div>
        {item.description && <div style={{ marginTop: '1rem' }}><div className="detail-label">Description</div><div className="detail-value">{item.description}</div></div>}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Test Suite</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Type</label>
                    <select className="form-select" value={form.type || ''} onChange={(e) => setForm({ ...form, type: e.target.value as TestType })}>
                      {TEST_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as TestStatus })}>
                      {TEST_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Component</label>
                  <select className="form-select" value={form.component_id || ''} onChange={(e) => setForm({ ...form, component_id: e.target.value || undefined })}>
                    <option value="">No component</option>
                    {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">File Path</label>
                  <input className="form-input" value={form.file_path || ''} onChange={(e) => setForm({ ...form, file_path: e.target.value })} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Test Count</label>
                    <input className="form-input" type="number" min="0" value={form.test_count ?? ''} onChange={(e) => setForm({ ...form, test_count: Number(e.target.value) })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Passed</label>
                    <input className="form-input" type="number" min="0" value={form.passed_count ?? ''} onChange={(e) => setForm({ ...form, passed_count: Number(e.target.value) })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Failed</label>
                    <input className="form-input" type="number" min="0" value={form.failed_count ?? ''} onChange={(e) => setForm({ ...form, failed_count: Number(e.target.value) })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Coverage %</label>
                  <input className="form-input" type="number" min="0" max="100" step="0.1" value={form.coverage_percent ?? ''} onChange={(e) => setForm({ ...form, coverage_percent: Number(e.target.value) })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}