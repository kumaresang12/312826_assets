import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_appointment, update_appointment, delete_appointment } from '../api-client';
import type { AppointmentResponse, AppointmentUpdate, AppointmentType } from '../types';
import { APPOINTMENT_TYPE_OPTIONS, APPOINTMENT_STATUS_OPTIONS } from '../types';
function formatDateTime(dt: string): string {
  return new Date(dt).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}
export default function AppointmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [appointment, setAppointment] = useState<AppointmentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<AppointmentUpdate>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const a = await get_appointment(id);
        setAppointment(a);
      } catch (e) {
        setToast({ msg: (e as Error).message, type: 'error' });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!appointment) return;
    setForm({ appointment_datetime: appointment.appointment_datetime.slice(0, 16), appointment_type: appointment.appointment_type, duration_minutes: appointment.duration_minutes, reason_for_visit: appointment.reason_for_visit, notes: appointment.notes, status: appointment.status });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_appointment(id, form);
      setAppointment(updated);
      setToast({ msg: 'Appointment updated', type: 'success' });
      setModalOpen(false);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const handleCancel = async () => {
    if (!id || !window.confirm('Cancel this appointment?')) return;
    try {
      await delete_appointment(id);
      setToast({ msg: 'Appointment cancelled', type: 'success' });
      setTimeout(() => navigate('/appointments'), 1000);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    }
  };
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (!appointment) return <div className="empty-state"><div className="empty-state-icon">❌</div><div className="empty-state-text">Appointment not found</div></div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <div className="detail-title">Appointment Details</div>
          <div className="detail-subtitle">{formatDateTime(appointment.appointment_datetime)} • <span className={`pill pill-${appointment.status}`}>{appointment.status.replace(/_/g, ' ')}</span></div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
          {appointment.status !== 'cancelled' && appointment.status !== 'completed' && <button className="btn btn-danger" onClick={handleCancel}>Cancel Appointment</button>}
        </div>
      </div>
      <div className="detail-section">
        <h4 className="detail-section-title">Patient Information</h4>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Patient Name</div><div className="detail-value">{appointment.patient_name}</div></div>
          <div className="detail-item"><div className="detail-label">Patient MRN</div><div className="detail-value">{appointment.patient_mrn}</div></div>
        </div>
      </div>
      <div className="detail-section">
        <h4 className="detail-section-title">Appointment Details</h4>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Provider</div><div className="detail-value">{appointment.provider_name}</div></div>
          <div className="detail-item"><div className="detail-label">Type</div><div className="detail-value"><span className={`pill pill-${appointment.appointment_type}`}>{appointment.appointment_type.replace(/_/g, ' ')}</span></div></div>
          <div className="detail-item"><div className="detail-label">Duration</div><div className="detail-value">{appointment.duration_minutes} minutes</div></div>
          <div className="detail-item"><div className="detail-label">Reason for Visit</div><div className="detail-value">{appointment.reason_for_visit || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Notes</div><div className="detail-value">{appointment.notes || '-'}</div></div>
        </div>
      </div>
      <div className="detail-section">
        <h4 className="detail-section-title">Actions</h4>
        <button className="btn btn-primary" onClick={() => navigate(`/medical-records?patient_id=${appointment.patient_id}&appointment_id=${appointment.id}`)}>Create Medical Record</button>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Appointment</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">Date & Time</label><input type="datetime-local" className="form-input" value={form.appointment_datetime || ''} onChange={e => setForm(f => ({ ...f, appointment_datetime: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Type</label><select className="form-select" value={form.appointment_type || ''} onChange={e => setForm(f => ({ ...f, appointment_type: e.target.value as AppointmentType }))}>{APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Duration (minutes)</label><select className="form-select" value={form.duration_minutes || ''} onChange={e => setForm(f => ({ ...f, duration_minutes: Number(e.target.value) }))}>{[15, 30, 45, 60, 90, 120].map(d => <option key={d} value={d}>{d}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as AppointmentUpdate['status'] }))}>{APPOINTMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}</select></div>
              </div>
              <div className="form-group"><label className="form-label">Reason for Visit</label><textarea className="form-textarea" value={form.reason_for_visit || ''} onChange={e => setForm(f => ({ ...f, reason_for_visit: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}