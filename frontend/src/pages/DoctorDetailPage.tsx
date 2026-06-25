import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_doctor, update_doctor } from '../api-client';
import type { DoctorResponse, DoctorUpdate } from '../types';
import { DOCTOR_STATUS_OPTIONS } from '../types';
export default function DoctorDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState<DoctorResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<DoctorUpdate>({});
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const d = await get_doctor(id);
        setDoctor(d);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!doctor) return;
    setForm({ first_name: doctor.first_name, last_name: doctor.last_name, specialty: doctor.specialty, license_number: doctor.license_number, phone: doctor.phone, email: doctor.email, consultation_fee: doctor.consultation_fee, bio: doctor.bio, status: doctor.status });
    setShowModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    try {
      const updated = await update_doctor(id, form);
      setDoctor(updated);
      setShowModal(false);
      setToast('Doctor updated successfully');
    } catch (e) { setToast((e as Error).message); }
  };
  if (loading) return <div className="card"><div className="loading-skeleton" style={{ height: '300px' }}></div></div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!doctor) return null;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">Dr. {doctor.first_name} {doctor.last_name}</h1>
          <p className="detail-subtitle">{doctor.specialty}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-section">
          <h3 className="detail-section-title">Professional Information</h3>
          <div className="detail-grid">
            <div className="detail-field"><div className="detail-field-label">Specialty</div><div className="detail-field-value">{doctor.specialty}</div></div>
            <div className="detail-field"><div className="detail-field-label">License Number</div><div className="detail-field-value">{doctor.license_number || '-'}</div></div>
            <div className="detail-field"><div className="detail-field-label">Consultation Fee</div><div className="detail-field-value">{doctor.consultation_fee ? `$${doctor.consultation_fee}` : '-'}</div></div>
            <div className="detail-field"><div className="detail-field-label">Status</div><div className="detail-field-value"><span className={`pill pill-${doctor.status === 'active' ? 'green' : doctor.status === 'on_leave' ? 'yellow' : 'gray'}`}>{doctor.status}</span></div></div>
          </div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Contact Information</h3>
          <div className="detail-grid">
            <div className="detail-field"><div className="detail-field-label">Phone</div><div className="detail-field-value">{doctor.phone}</div></div>
            <div className="detail-field"><div className="detail-field-label">Email</div><div className="detail-field-value">{doctor.email || '-'}</div></div>
          </div>
        </div>
        {doctor.bio && (
          <div className="detail-section">
            <h3 className="detail-section-title">Biography</h3>
            <div className="detail-field-value">{doctor.bio}</div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Doctor</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name <span className="required">*</span></label>
                  <input className="form-input" value={form.first_name || ''} onChange={e => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name <span className="required">*</span></label>
                  <input className="form-input" value={form.last_name || ''} onChange={e => setForm({ ...form, last_name: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Specialty <span className="required">*</span></label>
                  <input className="form-input" value={form.specialty || ''} onChange={e => setForm({ ...form, specialty: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">License Number</label>
                  <input className="form-input" value={form.license_number || ''} onChange={e => setForm({ ...form, license_number: e.target.value || null })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Phone <span className="required">*</span></label>
                  <input className="form-input" value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input type="email" className="form-input" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value || null })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Consultation Fee</label>
                <input type="number" className="form-input" value={form.consultation_fee || ''} onChange={e => setForm({ ...form, consultation_fee: e.target.value ? Number(e.target.value) : null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Bio</label>
                <textarea className="form-textarea" value={form.bio || ''} onChange={e => setForm({ ...form, bio: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as DoctorUpdate['status'] })}>
                  {DOCTOR_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}