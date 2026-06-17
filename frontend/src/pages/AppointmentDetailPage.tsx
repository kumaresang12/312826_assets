import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_appointment, update_appointment, update_appointment_status } from '../api-client';
import type { AppointmentResponse, AppointmentUpdate, AppointmentStatus } from '../types';
import { APPOINTMENT_STATUS_OPTIONS, APPOINTMENT_TYPE_OPTIONS } from '../types';
export default function AppointmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [appointment, setAppointment] = useState<AppointmentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [form, setForm] = useState<AppointmentUpdate>({});
  const [statusForm, setStatusForm] = useState<{ status: AppointmentStatus; cancellation_reason?: string }>({ status: 'scheduled' });
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_appointment(id);
        setAppointment(data);
        setError(null);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!appointment) return;
    setForm({ provider_id: appointment.provider_id, appointment_datetime: appointment.appointment_datetime.slice(0, 16), duration_minutes: appointment.duration_minutes, appointment_type: appointment.appointment_type, reason_for_visit: appointment.reason_for_visit, notes: appointment.notes });
    setShowModal(true);
  };
  const openStatusModal = () => {
    if (!appointment) return;
    setStatusForm({ status: appointment.status, cancellation_reason: '' });
    setShowStatusModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    try {
      const updated = await update_appointment(id, form);
      setAppointment(updated);
      setShowModal(false);
      setToast('Appointment updated');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusUpdate = async () => {
    if (!id) return;
    try {
      const updated = await update_appointment_status(id, statusForm);
      setAppointment(updated);
      setShowStatusModal(false);
      setToast('Status updated');
    } catch (e) { setToast((e as Error).message); }
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { scheduled: 'pill-blue', confirmed: 'pill-cyan', checked_in: 'pill-indigo', in_progress: 'pill-yellow', completed: 'pill-green', cancelled: 'pill-red', no_show: 'pill-orange' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  const getTypePill = (type: string) => {
    const colors: Record<string, string> = { new_patient: 'pill-purple', follow_up: 'pill-blue', urgent: 'pill-red', routine: 'pill-gray', telehealth: 'pill-teal' };
    return <span className={`pill ${colors[type] || 'pill-gray'}`}>{type.replace('_', ' ')}</span>;
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p><button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button></div>;
  if (!appointment) return <div className="empty-state"><p>Appointment not found</p></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointment Details</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openStatusModal}>Update Status</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3>Appointment Info</h3>
          <div className="detail-row"><span className="detail-label">Date/Time</span><span className="detail-value">{new Date(appointment.appointment_datetime).toLocaleString()}</span></div>
          <div className="detail-row"><span className="detail-label">Duration</span><span className="detail-value">{appointment.duration_minutes} minutes</span></div>
          <div className="detail-row"><span className="detail-label">Type</span><span className="detail-value">{getTypePill(appointment.appointment_type)}</span></div>
          <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value">{getStatusPill(appointment.status)}</span></div>
        </div>
        <div className="detail-section">
          <h3>Patient</h3>
          <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{appointment.patient_name}</span></div>
          <div className="detail-row"><span className="detail-label">MRN</span><span className="detail-value">{appointment.patient_mrn}</span></div>
        </div>
        <div className="detail-section">
          <h3>Provider</h3>
          <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">Dr. {appointment.provider_name}</span></div>
        </div>
        <div className="detail-section" style={{ gridColumn: '1 / -1' }}>
          <h3>Details</h3>
          <div className="detail-row"><span className="detail-label">Reason for Visit</span><span className="detail-value">{appointment.reason_for_visit || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Notes</span><span className="detail-value">{appointment.notes || '-'}</span></div>
          {appointment.cancellation_reason && <div className="detail-row"><span className="detail-label">Cancellation Reason</span><span className="detail-value">{appointment.cancellation_reason}</span></div>}
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Edit Appointment</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group"><label>Date/Time</label><input type="datetime-local" value={form.appointment_datetime || ''} onChange={e => setForm({ ...form, appointment_datetime: e.target.value })} /></div>
              <div className="form-group"><label>Duration (min)</label><input type="number" min={5} max={480} value={form.duration_minutes || 30} onChange={e => setForm({ ...form, duration_minutes: Number(e.target.value) })} /></div>
              <div className="form-group"><label>Type</label><select value={form.appointment_type || ''} onChange={e => setForm({ ...form, appointment_type: e.target.value as AppointmentUpdate['appointment_type'] })}>{APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label>Reason for Visit</label><textarea value={form.reason_for_visit || ''} onChange={e => setForm({ ...form, reason_for_visit: e.target.value })} /></div>
              <div className="form-group"><label>Notes</label><textarea value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {showStatusModal && (
        <div className="modal-overlay" onClick={() => setShowStatusModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Update Status</h2>
              <button className="modal-close" onClick={() => setShowStatusModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group"><label>Status</label>
                <select value={statusForm.status} onChange={e => setStatusForm({ ...statusForm, status: e.target.value as AppointmentStatus })}>
                  {APPOINTMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              {statusForm.status === 'cancelled' && (
                <div className="form-group"><label>Cancellation Reason</label><textarea value={statusForm.cancellation_reason || ''} onChange={e => setStatusForm({ ...statusForm, cancellation_reason: e.target.value })} /></div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowStatusModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleStatusUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}