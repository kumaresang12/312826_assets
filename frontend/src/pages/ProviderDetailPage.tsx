import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_provider, update_provider } from '../api-client';
import type { ProviderResponse, ProviderUpdateRequest } from '../types';
import { PROVIDER_STATUS_OPTIONS } from '../types';
function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}
function getStatusPill(status?: string) {
  const colors: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', on_leave: 'pill-orange' };
  return <span className={`pill ${colors[status || ''] || 'pill-gray'}`}>{status?.replace('_', ' ') || 'N/A'}</span>;
}
export default function ProviderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [provider, setProvider] = useState<ProviderResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<ProviderUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_provider(id);
      setProvider(data);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleEdit = () => {
    if (!provider) return;
    setForm({ first_name: provider.first_name, last_name: provider.last_name, specialty: provider.specialty, email: provider.email, phone: provider.phone, department: provider.department, status: provider.status });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      await update_provider(id, form);
      setToast({ msg: 'Provider updated', type: 'success' });
      setShowModal(false);
      loadData();
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!provider) return <div className="empty-state"><p>Provider not found</p></div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">Dr. {provider.first_name} {provider.last_name}</h1>
          <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <span style={{ color: 'var(--gray-500)' }}>{provider.specialty}</span>
            {getStatusPill(provider.status)}
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={handleEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <h3 className="section-title">Provider Information</h3>
        <div className="detail-grid">
          <div className="detail-field"><div className="detail-label">First Name</div><div className="detail-value">{provider.first_name}</div></div>
          <div className="detail-field"><div className="detail-label">Last Name</div><div className="detail-value">{provider.last_name}</div></div>
          <div className="detail-field"><div className="detail-label">NPI</div><div className="detail-value">{provider.npi}</div></div>
          <div className="detail-field"><div className="detail-label">Specialty</div><div className="detail-value">{provider.specialty}</div></div>
          <div className="detail-field"><div className="detail-label">Department</div><div className="detail-value">{provider.department || '-'}</div></div>
          <div className="detail-field"><div className="detail-label">Status</div><div className="detail-value">{getStatusPill(provider.status)}</div></div>
        </div>
        <h3 className="section-title">Contact Information</h3>
        <div className="detail-grid">
          <div className="detail-field"><div className="detail-label">Email</div><div className="detail-value">{provider.email || '-'}</div></div>
          <div className="detail-field"><div className="detail-label">Phone</div><div className="detail-value">{provider.phone || '-'}</div></div>
        </div>
        <h3 className="section-title">Record Info</h3>
        <div className="detail-grid">
          <div className="detail-field"><div className="detail-label">Created</div><div className="detail-value">{formatDate(provider.created_at)}</div></div>
          <div className="detail-field"><div className="detail-label">Updated</div><div className="detail-value">{formatDate(provider.updated_at)}</div></div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Provider</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input className="form-input" value={form.first_name || ''} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input className="form-input" value={form.last_name || ''} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Specialty</label>
                    <input className="form-input" value={form.specialty || ''} onChange={e => setForm(f => ({ ...f, specialty: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Department</label>
                    <input className="form-input" value={form.department || ''} onChange={e => setForm(f => ({ ...f, department: e.target.value || undefined }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input className="form-input" type="email" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value || undefined }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value || undefined }))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as ProviderUpdateRequest['status'] }))}>
                    {PROVIDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}