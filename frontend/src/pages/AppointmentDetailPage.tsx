import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_appointment, update_appointment } from '../api-client';
import type { AppointmentResponse, AppointmentUpdate } from '../types';
import { APPOINTMENT_STATUS_OPTIONS, APPOINTMENT_TYPE_OPTIONS } from '../types';
export default function AppointmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [appointment, setAppointment] = useState<AppointmentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<AppointmentUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_appointment(id);
        setAppointment(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const formatDateTime = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  };
  const openEdit = () => {
    if (!appointment) return;
    setForm({
      scheduled_at: appointment.scheduled_at.slice(0, 16),
      duration_minutes: appointment.duration_minutes,
      appointment_type: appointment.appointment_type,
      status: appointment.status,
      reason: appointment.reason || undefined,
      notes: appointment.notes || undefined,
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_appointment(id, form);
      setAppointment(updated);
      setToast('Appointment updated successfully');
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleStatusChange = async (newStatus: AppointmentUpdate['status']) => {
    if (!id) return;
    setUpdatingStatus(true);
    try {
      const updated = await update_appointment(id, { status: newStatus });
      setAppointment(updated);
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingStatus(false);
    }
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (loading) return <div className="loading">Loading appointment...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!appointment) return <div className="card">Appointment not found</div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">Appointment #{appointment.appointment_number}</h1>
          <div className="detail-subtitle">{formatDateTime(appointment.scheduled_at)}</div>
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
              <h3 className="detail-section-title">Appointment Details</h3>
              <div className="detail-field"><div className="detail-label">Type</div><div className="detail-value"><span className={`pill pill-${appointment.appointment_type}`}>{appointment.appointment_type}</span></div></div>
              <div className="detail-field">
                <div className="detail-label">Status</div>
                <div className="detail-value">
                  <select className="inline-status-select" value={appointment.status} disabled={updatingStatus} onChange={(e) => handleStatusChange(e.target.value as AppointmentUpdate['status'])}>
                    {APPOINTMENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="detail-field"><div className="detail-label">Duration</div><div className="detail-value">{appointment.duration_minutes} minutes</div></div>
              <div className="detail-field"><div className="detail-label">Reason</div><div className="detail-value">{appointment.reason || '-'}</div></div>
            </div>
          </div>
          <div>
            <div className="detail-section">
              <h3 className="detail-section-title">Patient & Provider</h3>
              <div className="detail-field">
                <div className="detail-label">Patient</div>
                <div className="detail-value"><a className="detail-link" onClick={() => navigate(`/patients/${appointment.patient_id}`)}>{appointment.patient_name}</a></div>
              </div>
              <div className="detail-field">
                <div className="detail-label">Provider</div>
                <div className="detail-value"><a className="detail-link" onClick={() => navigate(`/providers/${appointment.provider_id}`)}>{appointment.provider_name}</a></div>
              </div>
            </div>
          </div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Notes</h3>
          <div className="detail-value">{appointment.notes || 'No notes'}</div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Appointment</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Date & Time</label>
                  <input type="datetime-local" className="form-input" value={form.scheduled_at || ''} onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Duration (minutes)</label>
                  <input type="number" min="15" max="240" className="form-input" value={form.duration_minutes || ''} onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Appointment Type</label>
                  <select className="form-select" value={form.appointment_type || ''} onChange={(e) => setForm({ ...form, appointment_type: e.target.value as AppointmentUpdate['appointment_type'] })}>
                    {APPOINTMENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as AppointmentUpdate['status'] })}>
                    {APPOINTMENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Reason</label>
                  <input className="form-input" value={form.reason || ''} onChange={(e) => setForm({ ...form, reason: e.target.value || undefined })} />
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value || undefined })} />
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