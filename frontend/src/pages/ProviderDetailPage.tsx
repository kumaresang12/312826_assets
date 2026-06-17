import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_provider, update_provider } from '../api-client';
import type { ProviderResponse, ProviderUpdate } from '../types';
import { PROVIDER_STATUS_OPTIONS } from '../types';
export default function ProviderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [provider, setProvider] = useState<ProviderResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<ProviderUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_provider(id);
        setProvider(data);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const openEdit = () => {
    if (!provider) return;
    setForm({ first_name: provider.first_name, last_name: provider.last_name, specialty: provider.specialty, email: provider.email, phone: provider.phone, license_number: provider.license_number, license_state: provider.license_state, status: provider.status });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_provider(id, form);
      setProvider(updated);
      setToast('Provider updated');
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!provider) return <div className="error">Provider not found</div>;
  const statusCls = provider.status === 'active' ? 'pill-green' : provider.status === 'inactive' ? 'pill-gray' : 'pill-yellow';
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <div className="detail-title">Dr. {provider.first_name} {provider.last_name}</div>
          <div style={{ marginTop: '0.5rem' }}><span className={`pill ${statusCls}`}>{provider.status.replace('_', ' ')}</span></div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">NPI</div><div className="detail-value">{provider.npi}</div></div>
          <div className="detail-item"><div className="detail-label">Specialty</div><div className="detail-value">{provider.specialty}</div></div>
          <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{provider.phone || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{provider.email || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">License Number</div><div className="detail-value">{provider.license_number || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">License State</div><div className="detail-value">{provider.license_state || '-'}</div></div>
        </div>
        <div className="detail-section">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(provider.created_at).toLocaleString()}</div></div>
            <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(provider.updated_at).toLocaleString()}</div></div>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Edit Provider</div>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">First Name</label><input className="form-input" value={form.first_name || ''} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Last Name</label><input className="form-input" value={form.last_name || ''} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} /></div>
              </div>
              <div className="form-group"><label className="form-label">Specialty</label><input className="form-input" value={form.specialty || ''} onChange={e => setForm(f => ({ ...f, specialty: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Email</label><input type="email" className="form-input" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">License Number</label><input className="form-input" value={form.license_number || ''} onChange={e => setForm(f => ({ ...f, license_number: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">License State</label><input className="form-input" value={form.license_state || ''} onChange={e => setForm(f => ({ ...f, license_state: e.target.value }))} maxLength={2} /></div>
              </div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as ProviderUpdate['status'] }))}>{PROVIDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleSubmit}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}