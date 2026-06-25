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
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ProviderUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_provider(id);
        setProvider(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const openEdit = () => {
    if (!provider) return;
    setForm({
      first_name: provider.first_name,
      last_name: provider.last_name,
      specialty: provider.specialty,
      license_number: provider.license_number,
      email: provider.email,
      phone: provider.phone,
      office_location: provider.office_location || undefined,
      consultation_fee: provider.consultation_fee || undefined,
      bio: provider.bio || undefined,
      status: provider.status,
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_provider(id, form);
      setProvider(updated);
      setToast('Provider updated successfully');
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (loading) return <div className="loading">Loading provider...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!provider) return <div className="card">Provider not found</div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">Dr. {provider.first_name} {provider.last_name}</h1>
          <div className="detail-subtitle">Provider #{provider.provider_number} • {provider.specialty}</div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div>
            <div className="detail-section">
              <h3 className="detail-section-title">Professional Information</h3>
              <div className="detail-field"><div className="detail-label">Specialty</div><div className="detail-value">{provider.specialty}</div></div>
              <div className="detail-field"><div className="detail-label">License Number</div><div className="detail-value">{provider.license_number}</div></div>
              <div className="detail-field"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${provider.status}`}>{provider.status}</span></div></div>
              <div className="detail-field"><div className="detail-label">Consultation Fee</div><div className="detail-value">{provider.consultation_fee ? `$${provider.consultation_fee.toFixed(2)}` : '-'}</div></div>
            </div>
          </div>
          <div>
            <div className="detail-section">
              <h3 className="detail-section-title">Contact Information</h3>
              <div className="detail-field"><div className="detail-label">Phone</div><div className="detail-value">{provider.phone}</div></div>
              <div className="detail-field"><div className="detail-label">Email</div><div className="detail-value">{provider.email}</div></div>
              <div className="detail-field"><div className="detail-label">Office Location</div><div className="detail-value">{provider.office_location || '-'}</div></div>
            </div>
          </div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Bio</h3>
          <div className="detail-value">{provider.bio || 'No bio available'}</div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Provider</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input className="form-input" value={form.first_name || ''} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input className="form-input" value={form.last_name || ''} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Specialty</label>
                  <input className="form-input" value={form.specialty || ''} onChange={(e) => setForm({ ...form, specialty: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">License Number</label>
                  <input className="form-input" value={form.license_number || ''} onChange={(e) => setForm({ ...form, license_number: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input type="email" className="form-input" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="form-input" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Office Location</label>
                  <input className="form-input" value={form.office_location || ''} onChange={(e) => setForm({ ...form, office_location: e.target.value || undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Consultation Fee ($)</label>
                  <input type="number" step="0.01" className="form-input" value={form.consultation_fee || ''} onChange={(e) => setForm({ ...form, consultation_fee: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as ProviderUpdate['status'] })}>
                    {PROVIDER_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Bio</label>
                  <textarea className="form-textarea" value={form.bio || ''} onChange={(e) => setForm({ ...form, bio: e.target.value || undefined })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}