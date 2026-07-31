import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, update_application } from '../api-client';
import type { ApplicationResponse, ApplicationUpdate } from '../types';
import { WAVE_OPTIONS, APPLICATION_STATUS_OPTIONS, CATEGORY_OPTIONS } from '../types';
const formatCoverage = (val: number | null) => {
  if (val === null) return 'N/A';
  const cls = val >= 80 ? 'coverage-good' : val >= 60 ? 'coverage-medium' : 'coverage-poor';
  return <span className={cls}>{val.toFixed(1)}%</span>;
};
export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<ApplicationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<ApplicationUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_application(id);
        setItem(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleEdit = () => {
    if (!item) return;
    setForm({
      name: item.name,
      description: item.description || undefined,
      wave: item.wave,
      category: item.category,
      status: item.status,
      progress_percentage: item.progress_percentage,
      unit_test_coverage: item.unit_test_coverage || undefined,
      integration_test_coverage: item.integration_test_coverage || undefined,
      e2e_test_coverage: item.e2e_test_coverage || undefined,
      bundle_size_kb: item.bundle_size_kb || undefined,
      tech_lead: item.tech_lead || undefined,
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_application(id, form);
      setItem(updated);
      setShowModal(false);
      setToast('Application updated');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!item) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{item.name}</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={handleEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Wave</div><div className="detail-value">{item.wave.replace('_', ' ')}</div></div>
          <div className="detail-item"><div className="detail-label">Category</div><div className="detail-value">{item.category.replace('_', ' ')}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value">{item.status.replace('_', ' ')}</div></div>
          <div className="detail-item"><div className="detail-label">Progress</div><div className="detail-value">{item.progress_percentage}%</div></div>
          <div className="detail-item"><div className="detail-label">Tech Lead</div><div className="detail-value">{item.tech_lead || '—'}</div></div>
          <div className="detail-item"><div className="detail-label">Bundle Size</div><div className="detail-value">{item.bundle_size_kb ? `${item.bundle_size_kb} KB` : '—'}</div></div>
          <div className="detail-item"><div className="detail-label">Unit Test Coverage</div><div className="detail-value">{formatCoverage(item.unit_test_coverage)}</div></div>
          <div className="detail-item"><div className="detail-label">Integration Test Coverage</div><div className="detail-value">{formatCoverage(item.integration_test_coverage)}</div></div>
          <div className="detail-item"><div className="detail-label">E2E Test Coverage</div><div className="detail-value">{formatCoverage(item.e2e_test_coverage)}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(item.created_at).toLocaleString()}</div></div>
          <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(item.updated_at).toLocaleString()}</div></div>
        </div>
        {item.description && (
          <div style={{ marginTop: '1.5rem' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{item.description}</div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Application</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Wave</label>
                <select className="form-select" value={form.wave} onChange={(e) => setForm({ ...form, wave: e.target.value as typeof form.wave })}>
                  {WAVE_OPTIONS.map((w) => <option key={w} value={w}>{w.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select className="form-select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as typeof form.category })}>
                  {CATEGORY_OPTIONS.map((c) => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as typeof form.status })}>
                  {APPLICATION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Progress (%)</label>
                <input className="form-input" type="number" min="0" max="100" value={form.progress_percentage || 0} onChange={(e) => setForm({ ...form, progress_percentage: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Tech Lead</label>
                <input className="form-input" value={form.tech_lead || ''} onChange={(e) => setForm({ ...form, tech_lead: e.target.value })} />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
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