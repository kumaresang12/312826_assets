import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_appointment, update_appointment } from '../api-client';
import type { AppointmentResponse, AppointmentUpdate } from '../types';
import { APPOINTMENT_STATUS_OPTIONS, DEPARTMENT_OPTIONS, APPOINTMENT_TYPE_OPTIONS } from '../types';

export default function AppointmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [appointment, setAppointment] = useState<AppointmentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<AppointmentUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadAppointment = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_appointment(id);
      setAppointment(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAppointment(); }, [id]);

  const openEdit = () => {
    if (!appointment) return;
    setForm({
      doctor_name: appointment.doctor_name, department: appointment.department,
      appointment_datetime: appointment.appointment_datetime.slice(0, 16),
      duration_minutes: appointment.duration_minutes, appointment_type: appointment.appointment_type,
      status: appointment.status, reason: appointment.reason, notes: appointment.notes,
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      await update_appointment(id, form);
      setToast('Appointment updated');
      setModalOpen(false);
      loadAppointment();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const formatDateTime = (d: string) => new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });

  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>;
  if (!appointment) return <div className="card"><p>Appointment not found</p></div>;

  return (
    <div className="detail-page">
      <div className="card">
        <div className="detail-header">
          <div>
            <h2 className="detail-title">Appointment Details</h2>
            <p className="detail-subtitle">{formatDateTime(appointment.appointment_datetime)}</p>
          </div>
          <div className="detail-actions">
            <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
            <button className="btn btn-primary" onClick={openEdit}>Edit</button>
          </div>
        </div>
        <div className="detail-section">
          <h4>Appointment Information</h4>
          <div className="detail-grid">
            <div className="detail-item"><div className="label">Status</div><div className="value"><span className={`status-pill status-${appointment.status}`}>{appointment.status.replace('_', ' ')}</span></div></div>
            <div className="detail-item"><div className="label">Type</div><div className="value">{appointment.appointment_type.replace('_', ' ')}</div></div>
            <div className="detail-item"><div className="label">Department</div><div className="value">{appointment.department.replace('_', ' ')}</div></div>
            <div className="detail-item"><div className="label">Duration</div><div className="value">{appointment.duration_minutes} minutes</div></div>
            <div className="detail-item"><div className="label">Doctor</div><div className="value">{appointment.doctor_name}</div></div>
          </div>
        </div>
        <div className="detail-section">
          <h4>Patient Information</h4>
          <div className="detail-grid">
            <div className="detail-item"><div className="label">Name</div><div className="value">{appointment.patient_name}</div></div>
            <div className="detail-item"><div className="label">MRN</div><div className="value"><a href="#" onClick={(e) => { e.preventDefault(); navigate(`/patients/${appointment.patient_id}`); }}>{appointment.patient_mrn}</a></div></div>
          </div>
        </div>
        <div className="detail-section">
          <h4>Details</h4>
          <div className="detail-grid">
            <div className="detail-item"><div className="label">Reason</div><div className="value">{appointment.reason || '-'}</div></div>
            <div className="detail-item"><div className="label">Notes</div><div className="value">{appointment.notes || '-'}</div></div>
          </div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Appointment</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label>Doctor</label>
                  <input type="text" value={form.doctor_name || ''} onChange={(e) => setForm({ ...form, doctor_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Status</label>
                  <select value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as typeof form.status })}>
                    {APPOINTMENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Department</label>
                  <select value={form.department || ''} onChange={(e) => setForm({ ...form, department: e.target.value as typeof form.department })}>
                    {DEPARTMENT_OPTIONS.map((d) => <option key={d} value={d}>{d.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Type</label>
                  <select value={form.appointment_type || ''} onChange={(e) => setForm({ ...form, appointment_type: e.target.value as typeof form.appointment_type })}>
                    {APPOINTMENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Date & Time</label>
                  <input type="datetime-local" value={form.appointment_datetime || ''} onChange={(e) => setForm({ ...form, appointment_datetime: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Duration (minutes)</label>
                  <select value={form.duration_minutes || 30} onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })}>
                    {[15, 30, 45, 60, 90, 120].map((d) => <option key={d} value={d}>{d} min</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Reason</label>
                <input type="text" value={form.reason || ''} onChange={(e) => setForm({ ...form, reason: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label>Notes</label>
                <textarea value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}