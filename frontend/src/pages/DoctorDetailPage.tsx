import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_doctor, update_doctor } from '../api-client';
import { DOCTOR_STATUS_OPTIONS, WORKING_DAY_OPTIONS } from '../types';
import type { DoctorResponse, DoctorUpdate, DoctorStatus, WorkingDay } from '../types';
function formatDate(date: string) {
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}
function getStatusPill(status: DoctorStatus) {
  const map: Record<DoctorStatus, string> = { active: 'pill-green', inactive: 'pill-gray', on_leave: 'pill-yellow' };
  return map[status];
}
export default function DoctorDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState<DoctorResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [form, setForm] = useState<DoctorUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_doctor(id);
        setDoctor(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleEdit = () => {
    if (!doctor) return;
    setForm({ first_name: doctor.first_name, last_name: doctor.last_name, email: doctor.email, phone: doctor.phone, specialization: doctor.specialization, qualifications: doctor.qualifications, consultation_fee: doctor.consultation_fee, working_hours_start: doctor.working_hours_start, working_hours_end: doctor.working_hours_end, working_days: doctor.working_days as WorkingDay[], status: doctor.status });
    setShowEdit(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const data = await update_doctor(id, form);
      setDoctor(data);
      setShowEdit(false);
      setToast('Doctor updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const toggleDay = (day: WorkingDay) => {
    setForm(f => {
      const days = f.working_days || [];
      if (days.includes(day)) return { ...f, working_days: days.filter(d => d !== day) };
      return { ...f, working_days: [...days, day] };
    });
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!doctor) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Doctor Details</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={handleEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Name</div><div className="detail-value">{doctor.first_name} {doctor.last_name}</div></div>
          <div className="detail-item"><div className="detail-label">Specialization</div><div className="detail-value">{doctor.specialization}</div></div>
          <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{doctor.email}</div></div>
          <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{doctor.phone}</div></div>
          <div className="detail-item"><div className="detail-label">License Number</div><div className="detail-value">{doctor.license_number}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${getStatusPill(doctor.status)}`}>{doctor.status.replace('_', ' ')}</span></div></div>
          <div className="detail-item"><div className="detail-label">Consultation Fee</div><div className="detail-value">{formatCurrency(doctor.consultation_fee)}</div></div>
          <div className="detail-item"><div className="detail-label">Rating</div><div className="detail-value">{doctor.rating.toFixed(1)} ⭐ ({doctor.total_reviews} reviews)</div></div>
          <div className="detail-item"><div className="detail-label">Working Hours</div><div className="detail-value">{doctor.working_hours_start} - {doctor.working_hours_end}</div></div>
          <div className="detail-item"><div className="detail-label">Working Days</div><div className="detail-value">{doctor.working_days.join(', ') || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Qualifications</div><div className="detail-value">{doctor.qualifications || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDate(doctor.created_at)}</div></div>
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Doctor</h2>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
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
                  <label className="form-label">Email</label>
                  <input className="form-input" type="email" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Specialization</label>
                  <input className="form-input" value={form.specialization || ''} onChange={e => setForm(f => ({ ...f, specialization: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as DoctorStatus }))}>
                    {DOCTOR_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Qualifications</label>
                <textarea className="form-textarea" value={form.qualifications || ''} onChange={e => setForm(f => ({ ...f, qualifications: e.target.value || null }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Consultation Fee</label>
                  <input className="form-input" type="number" step="0.01" value={form.consultation_fee || ''} onChange={e => setForm(f => ({ ...f, consultation_fee: parseFloat(e.target.value) || 0 }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Working Hours Start</label>
                  <input className="form-input" type="time" value={form.working_hours_start || ''} onChange={e => setForm(f => ({ ...f, working_hours_start: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Working Hours End</label>
                  <input className="form-input" type="time" value={form.working_hours_end || ''} onChange={e => setForm(f => ({ ...f, working_hours_end: e.target.value }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Working Days</label>
                <div className="checkbox-group">
                  {WORKING_DAY_OPTIONS.map(day => (
                    <label key={day} className="checkbox-label">
                      <input type="checkbox" checked={(form.working_days || []).includes(day)} onChange={() => toggleDay(day)} />
                      {day}
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}