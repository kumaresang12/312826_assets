import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_appointment, update_appointment, delete_appointment, check_in_appointment, mark_no_show } from '../api-client';
import { APPOINTMENT_STATUS_OPTIONS, APPOINTMENT_TYPE_OPTIONS } from '../types';
import type { AppointmentResponse, AppointmentUpdate, AppointmentStatus, AppointmentType } from '../types';
function formatDate(date: string) {
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function formatTime(date: string) {
  return new Date(date).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}
function getStatusPill(status: AppointmentStatus) {
  const map: Record<AppointmentStatus, string> = { scheduled: 'pill-blue', confirmed: 'pill-cyan', checked_in: 'pill-purple', in_progress: 'pill-orange', completed: 'pill-green', cancelled: 'pill-gray', no_show: 'pill-red' };
  return map[status];
}
function getTypePill(type: AppointmentType) {
  const map: Record<AppointmentType, string> = { in_person: 'pill-blue', telehealth: 'pill-purple', home_visit: 'pill-teal' };
  return map[type];
}
export default function AppointmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [appointment, setAppointment] = useState<AppointmentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [form, setForm] = useState<AppointmentUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [actionPending, setActionPending] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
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
  const handleEdit = () => {
    if (!appointment) return;
    setForm({ appointment_datetime: appointment.appointment_datetime.slice(0, 16), appointment_type: appointment.appointment_type, duration_minutes: appointment.duration_minutes, reason_for_visit: appointment.reason_for_visit, symptoms: appointment.symptoms, notes: appointment.notes, status: appointment.status });
    setShowEdit(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const data = await update_appointment(id, form);
      setAppointment(data);
      setShowEdit(false);
      setToast('Appointment updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleCheckIn = async () => {
    if (!id) return;
    setActionPending('checkin');
    try {
      const data = await check_in_appointment(id);
      setAppointment(data);
      setToast('Patient checked in');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionPending(null);
    }
  };
  const handleNoShow = async () => {
    if (!id || !window.confirm('Mark this appointment as no-show?')) return;
    setActionPending('noshow');
    try {
      const data = await mark_no_show(id);
      setAppointment(data);
      setToast('Marked as no-show');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionPending(null);
    }
  };
  const handleCancel = async () => {
    if (!id || !window.confirm('Cancel this appointment?')) return;
    setActionPending('cancel');
    try {
      await delete_appointment(id);
      setToast('Appointment cancelled');
      navigate('/appointments');
    } catch (e) {
      setToast((e as Error).message);
      setActionPending(null);
    }
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!appointment) return null;
  const canCheckIn = ['scheduled', 'confirmed'].includes(appointment.status);
  const canNoShow = ['scheduled', 'confirmed', 'checked_in'].includes(appointment.status);
  const canCancel = !['completed', 'cancelled', 'no_show'].includes(appointment.status);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointment Details</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          {canCheckIn && <button className="btn btn-primary" onClick={handleCheckIn} disabled={actionPending === 'checkin'}>{actionPending === 'checkin' ? 'Checking in...' : 'Check-in'}</button>}
          {canNoShow && <button className="btn btn-secondary" onClick={handleNoShow} disabled={actionPending === 'noshow'}>{actionPending === 'noshow' ? 'Marking...' : 'Mark No-show'}</button>}
          <button className="btn btn-primary" onClick={handleEdit}>Edit</button>
          {canCancel && <button className="btn btn-danger" onClick={handleCancel} disabled={actionPending === 'cancel'}>{actionPending === 'cancel' ? 'Cancelling...' : 'Cancel'}</button>}
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Date & Time</div><div className="detail-value">{formatDate(appointment.appointment_datetime)} at {formatTime(appointment.appointment_datetime)}</div></div>
          <div className="detail-item"><div className="detail-label">Duration</div><div className="detail-value">{appointment.duration_minutes} minutes</div></div>
          <div className="detail-item"><div className="detail-label">Patient</div><div className="detail-value">{appointment.patient_name}</div></div>
          <div className="detail-item"><div className="detail-label">Doctor</div><div className="detail-value">{appointment.doctor_name} ({appointment.doctor_specialization})</div></div>
          <div className="detail-item"><div className="detail-label">Type</div><div className="detail-value"><span className={`pill ${getTypePill(appointment.appointment_type)}`}>{appointment.appointment_type.replace('_', ' ')}</span></div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${getStatusPill(appointment.status)}`}>{appointment.status.replace('_', ' ')}</span></div></div>
          <div className="detail-item"><div className="detail-label">Reason for Visit</div><div className="detail-value">{appointment.reason_for_visit}</div></div>
          <div className="detail-item"><div className="detail-label">Symptoms</div><div className="detail-value">{appointment.symptoms || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Notes</div><div className="detail-value">{appointment.notes || '-'}</div></div>
          {appointment.cancellation_reason && <div className="detail-item"><div className="detail-label">Cancellation Reason</div><div className="detail-value">{appointment.cancellation_reason}</div></div>}
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDate(appointment.created_at)}</div></div>
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Appointment</h2>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Date & Time</label>
                  <input className="form-input" type="datetime-local" value={form.appointment_datetime || ''} onChange={e => setForm(f => ({ ...f, appointment_datetime: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Type</label>
                  <select className="form-select" value={form.appointment_type || ''} onChange={e => setForm(f => ({ ...f, appointment_type: e.target.value as AppointmentType }))}>
                    {APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Duration (minutes)</label>
                  <input className="form-input" type="number" value={form.duration_minutes || ''} onChange={e => setForm(f => ({ ...f, duration_minutes: parseInt(e.target.value) || undefined }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as AppointmentStatus }))}>
                    {APPOINTMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Reason for Visit</label>
                <textarea className="form-textarea" value={form.reason_for_visit || ''} onChange={e => setForm(f => ({ ...f, reason_for_visit: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Symptoms</label>
                <textarea className="form-textarea" value={form.symptoms || ''} onChange={e => setForm(f => ({ ...f, symptoms: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || null }))} />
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