import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_subsystem, update_subsystem, list_test_suites } from '../api-client';
import { LAYER_OPTIONS, SUBSYSTEM_STATUS_OPTIONS } from '../types';
import type { SubsystemResponse, SubsystemUpdate, TestSuiteResponse, Layer, SubsystemStatus } from '../types';
export default function SubsystemDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<SubsystemResponse | null>(null);
  const [testSuites, setTestSuites] = useState<TestSuiteResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<SubsystemUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_subsystem(id);
        setItem(data);
        setForm({ name: data.name, description: data.description, layer: data.layer, status: data.status, source_file_path: data.source_file_path, target_header_path: data.target_header_path, lines_of_code: data.lines_of_code, progress_percent: data.progress_percent, notes: data.notes });
        const ts = await list_test_suites({ subsystem_id: id });
        setTestSuites(ts.items);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const handleSubmit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_subsystem(id, form);
      setItem(updated);
      setShowModal(false);
      setToast('Subsystem updated');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!item) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{item.name}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>Edit</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Layer</div><div className="detail-value" style={{ textTransform: 'uppercase' }}>{item.layer}</div></div>
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${item.status}`}>{item.status.replace('_', ' ')}</span></div></div>
            <div className="detail-item"><div className="detail-label">Progress</div><div className="detail-value"><div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><div className="progress-bar" style={{ width: '100px' }}><div className="progress-fill" style={{ width: `${item.progress_percent || 0}%` }} /></div><span>{item.progress_percent || 0}%</span></div></div></div>
            <div className="detail-item"><div className="detail-label">Lines of Code</div><div className="detail-value">{item.lines_of_code?.toLocaleString() || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Source File</div><div className="detail-value">{item.source_file_path || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Target Header</div><div className="detail-value">{item.target_header_path || '-'}</div></div>
            <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Description</div><div className="detail-value">{item.description || '-'}</div></div>
            <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Notes</div><div className="detail-value" style={{ whiteSpace: 'pre-wrap' }}>{item.notes || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(item.created_at).toLocaleString()}</div></div>
            <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(item.updated_at).toLocaleString()}</div></div>
          </div>
        </div>
      </div>
      <h3 style={{ marginBottom: '1rem' }}>Test Suites ({testSuites.length})</h3>
      <div className="card">
        {testSuites.length === 0 ? <div className="empty-state">No test suites for this subsystem.</div> : (
          <table>
            <thead><tr><th>Name</th><th>Type</th><th>Status</th><th>Coverage</th></tr></thead>
            <tbody>
              {testSuites.map(ts => (
                <tr key={ts.id}>
                  <td>{ts.name}</td>
                  <td>{ts.test_type}</td>
                  <td><span className={`pill pill-${ts.status}`}>{ts.status.replace('_', ' ')}</span></td>
                  <td>{ts.coverage_percent ?? 0}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Subsystem</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Layer</label>
                <select className="form-select" value={form.layer || ''} onChange={e => setForm(f => ({ ...f, layer: e.target.value as Layer }))}>
                  {LAYER_OPTIONS.map(l => <option key={l} value={l}>{l.toUpperCase()}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as SubsystemStatus }))}>
                  {SUBSYSTEM_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Progress %</label>
                <input className="form-input" type="number" min="0" max="100" value={form.progress_percent ?? ''} onChange={e => setForm(f => ({ ...f, progress_percent: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Source File Path</label>
                <input className="form-input" value={form.source_file_path || ''} onChange={e => setForm(f => ({ ...f, source_file_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Header Path</label>
                <input className="form-input" value={form.target_header_path || ''} onChange={e => setForm(f => ({ ...f, target_header_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Lines of Code</label>
                <input className="form-input" type="number" value={form.lines_of_code ?? ''} onChange={e => setForm(f => ({ ...f, lines_of_code: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}