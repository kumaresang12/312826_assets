import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_appointment, update_appointment, delete_appointment } from '../api-client';
import type { Appointment, AppointmentUpdate, AppointmentStatus } from '../types';
import { APPOINTMENT_STATUS_OPTIONS, APPOINTMENT_TYPE_OPTIONS } from '../types';

function formatDateTime(d: string): string { const dt = new Date(d); return dt.toLocaleDateString('en-US') + ' ' + dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); }
function capitalize(s: string): string { return s.charAt(0).toUpperCase() + s.slice(1).replace('_', ' '); }
function getStatusClass(s: AppointmentStatus): string {
  if (s === 'scheduled') return 'pill-blue';
  if (s === 'checked_in') return 'pill-cyan';
  if (s === 'in_progress') return 'pill-yellow';
  if (s === 'completed') return 'pill-green';
  if (s === 'cancelled') return 'pill-gray';
  if (s === 'no_show') return 'pill-red';
  return 'pill-gray';
}

export default function AppointmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [form, setForm] = useState<AppointmentUpdate>({});
  const [saving, setSaving] = useState(false);
  const [statusDropdown, setStatusDropdown] = useState(false);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const a = await get_appointment(id);
        setAppointment(a);
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const openEdit = () => {
    if (!appointment) return;
    setForm({
      appointment_type: appointment.appointment_type,
      scheduled_time: appointment.scheduled_time.slice(0, 16),
      duration_minutes: appointment.duration_minutes,
      reason: appointment.reason,
      department: appointment.department,
      provider_name: appointment.provider_name,
      notes: appointment.notes,
      status: appointment.status,
    });
    setShowEditModal(true);
  };

  const handleSubmit = async () => {
    if (!appointment) return;
    setSaving(true);
    try {
      const updated = await update_appointment(appointment.id, form);
      setAppointment(updated);
      setShowEditModal(false);
      setToast('Appointment updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!appointment || !window.confirm('Cancel this appointment?')) return;
    try {
      await delete_appointment(appointment.id);
      navigate('/appointments');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (status: AppointmentStatus) => {
    if (!appointment) return;
    try {
      const updated = await update_appointment(appointment.id, { status });
      setAppointment(updated);
      setStatusDropdown(false);
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (!appointment) return <div className="card">Appointment not found</div>;

  return (
    <div>
      <button className="back-btn" onClick={() => navigate('/appointments')}>← Back to Appointments</button>
      <div className="page-header">
        <h1 className="page-title">Appointment Details</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Cancel Appointment</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Patient</div>
            <div className="detail-value">
              <span className="clickable-link" onClick={() => navigate(`/patients/${appointment.patient_id}`)}>{appointment.patient_name}</span>
              <span style={{ color: 'var(--gray-500)', marginLeft: '0.5rem' }}>({appointment.patient_mrn})</span>
            </div>
          </div>
          <div className="detail-item"><div className="detail-label">Type</div><div className="detail-value">{capitalize(appointment.appointment_type)}</div></div>
          <div className="detail-item"><div className="detail-label">Date/Time</div><div className="detail-value">{formatDateTime(appointment.scheduled_time)}</div></div>
          <div className="detail-item"><div className="detail-label">Duration</div><div className="detail-value">{appointment.duration_minutes} minutes</div></div>
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value inline-dropdown">
              <span className={`pill ${getStatusClass(appointment.status)}`} onClick={() => setStatusDropdown(!statusDropdown)} style={{ cursor: 'pointer' }}>
                {capitalize(appointment.status)}
              </span>
              {statusDropdown && (
                <div className="dropdown-menu">
                  {APPOINTMENT_STATUS_OPTIONS.map(s => (
                    <div key={s} className="dropdown-item" onClick={() => handleStatusChange(s)}>{capitalize(s)}</div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="detail-item"><div className="detail-label">Department</div><div className="detail-value">{appointment.department || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Provider</div><div className="detail-value">{appointment.provider_name || '-'}</div></div>
        </div>
        <div className="detail-item" style={{ marginTop: '1rem' }}>
          <div className="detail-label">Reason</div>
          <div className="detail-value">{appointment.reason}</div>
        </div>
        {appointment.notes && (
          <div className="detail-item" style={{ marginTop: '1rem' }}>
            <div className="detail-label">Notes</div>
            <div className="detail-value">{appointment.notes}</div>
          </div>
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Appointment</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Type</label><select className="form-select" value={form.appointment_type || ''} onChange={e => setForm(f => ({ ...f, appointment_type: e.target.value as any }))}>{APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{capitalize(t)}</option>)}</select></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Date/Time</label><input type="datetime-local" className="form-input" value={form.scheduled_time || ''} onChange={e => setForm(f => ({ ...f, scheduled_time: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Duration (min)</label><input type="number" className="form-input" value={form.duration_minutes || ''} onChange={e => setForm(f => ({ ...f, duration_minutes: Number(e.target.value) }))} /></div>
              </div>
              <div className="form-group"><label className="form-label">Reason</label><textarea className="form-textarea" value={form.reason || ''} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Department</label><input className="form-input" value={form.department || ''} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Provider</label><input className="form-input" value={form.provider_name || ''} onChange={e => setForm(f => ({ ...f, provider_name: e.target.value }))} /></div>
              </div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as any }))}>{APPOINTMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{capitalize(s)}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}