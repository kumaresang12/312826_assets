import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_doctor, update_doctor } from '../api-client';
import type { Doctor, DoctorUpdate, DoctorSpecialty, DoctorStatus } from '../types';
import { DOCTOR_SPECIALTY_OPTIONS, DOCTOR_STATUS_OPTIONS } from '../types';
export default function DoctorDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<DoctorUpdate>({});
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const d = await get_doctor(id);
        setDoctor(d);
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
    if (!doctor) return;
    setForm({
      first_name: doctor.first_name, last_name: doctor.last_name, email: doctor.email,
      phone: doctor.phone, specialty: doctor.specialty, license_number: doctor.license_number,
      license_expiry: doctor.license_expiry, consultation_fee: doctor.consultation_fee,
      bio: doctor.bio, status: doctor.status,
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    try {
      const updated = await update_doctor(id, form);
      setDoctor(updated);
      setToast('Doctor updated');
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const formatSpecialty = (s: string) => s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  const formatCurrency = (n: number) => `$${n.toFixed(2)}`;
  const getStatusPill = (s: string) => {
    const c: Record<string, string> = { active: 'pill-green', on_leave: 'pill-yellow', inactive: 'pill-gray' };
    return <span className={`pill ${c[s] || 'pill-gray'}`}>{s.replace(/_/g, ' ')}</span>;
  };
  if (loading) return <div className="loading">Loading doctor...</div>;
  if (error || !doctor) return <div className="empty-state"><h3>{error || 'Doctor not found'}</h3></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Doctor Details</h1>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit Doctor</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3>Personal Information</h3>
          <div className="detail-row"><span className="detail-label">Employee ID</span><span className="detail-value">{doctor.employee_id}</span></div>
          <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">Dr. {doctor.first_name} {doctor.last_name}</span></div>
          <div className="detail-row"><span className="detail-label">Specialty</span><span className="detail-value">{formatSpecialty(doctor.specialty)}</span></div>
          <div className="detail-row"><span className="detail-label">Status</span>{getStatusPill(doctor.status)}</div>
        </div>
        <div className="detail-section">
          <h3>Contact Information</h3>
          <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{doctor.email}</span></div>
          <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{doctor.phone}</span></div>
        </div>
        <div className="detail-section">
          <h3>License & Fees</h3>
          <div className="detail-row"><span className="detail-label">License #</span><span className="detail-value">{doctor.license_number}</span></div>
          <div className="detail-row"><span className="detail-label">License Expiry</span><span className="detail-value">{formatDate(doctor.license_expiry)}</span></div>
          <div className="detail-row"><span className="detail-label">Consultation Fee</span><span className="detail-value">{formatCurrency(doctor.consultation_fee)}</span></div>
        </div>
        <div className="detail-section">
          <h3>Biography</h3>
          <p style={{ fontSize: '14px', color: 'var(--gray-600)' }}>{doctor.bio || 'No biography provided.'}</p>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Edit Doctor</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label>First Name</label>
                  <input className="form-input" value={form.first_name || ''} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Last Name</label>
                  <input className="form-input" value={form.last_name || ''} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Email</label>
                  <input type="email" className="form-input" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Phone</label>
                  <input className="form-input" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Specialty</label>
                  <select className="form-select" value={form.specialty || ''} onChange={(e) => setForm({ ...form, specialty: e.target.value as DoctorSpecialty })}>
                    {DOCTOR_SPECIALTY_OPTIONS.map((s) => <option key={s} value={s}>{formatSpecialty(s)}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>License Number</label>
                  <input className="form-input" value={form.license_number || ''} onChange={(e) => setForm({ ...form, license_number: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>License Expiry</label>
                  <input type="date" className="form-input" value={form.license_expiry || ''} onChange={(e) => setForm({ ...form, license_expiry: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Consultation Fee</label>
                  <input type="number" step="0.01" min="0" className="form-input" value={form.consultation_fee || 0} onChange={(e) => setForm({ ...form, consultation_fee: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label>Status</label>
                  <select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as DoctorStatus })}>
                    {DOCTOR_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group full-width">
                  <label>Bio</label>
                  <textarea className="form-textarea" value={form.bio || ''} onChange={(e) => setForm({ ...form, bio: e.target.value || null })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}