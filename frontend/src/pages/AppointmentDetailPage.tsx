import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_appointment, update_appointment, update_appointment_status } from '../api-client';
import type { AppointmentResponse, AppointmentUpdate } from '../types';
import { APPOINTMENT_STATUS_OPTIONS, APPOINTMENT_TYPE_OPTIONS } from '../types';
export default function AppointmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [appt, setAppt] = useState<AppointmentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<AppointmentUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_appointment(id);
        setAppt(data);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const openEdit = () => {
    if (!appt) return;
    setForm({ scheduled_at: appt.scheduled_at.slice(0, 16), duration_minutes: appt.duration_minutes, appointment_type: appt.appointment_type, reason: appt.reason, notes: appt.notes });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_appointment(id, form);
      setAppt(updated);
      setToast('Appointment updated');
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleStatusChange = async (status: AppointmentResponse['status']) => {
    if (!id) return;
    try {
      const updated = await update_appointment_status(id, { status });
      setAppt(updated);
      setToast('Status updated');
    } catch (e) { setToast((e as Error).message); }
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!appt) return <div className="error">Appointment not found</div>;
  const statusCls = appt.status === 'scheduled' ? 'pill-blue' : appt.status === 'confirmed' ? 'pill-indigo' : appt.status === 'checked_in' ? 'pill-teal' : appt.status === 'in_progress' ? 'pill-orange' : appt.status === 'completed' ? 'pill-green' : appt.status === 'cancelled' ? 'pill-red' : 'pill-gray';
  const typeCls = appt.appointment_type === 'in_person' ? 'pill-blue' : 'pill-purple';
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <div className="detail-title">Appointment</div>
          <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.5rem' }}>
            <span className={`pill ${typeCls}`}>{appt.appointment_type.replace('_', ' ')}</span>
            <span className={`pill ${statusCls}`}>{appt.status.replace('_', ' ')}</span>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Scheduled</div><div className="detail-value">{new Date(appt.scheduled_at).toLocaleString()}</div></div>
          <div className="detail-item"><div className="detail-label">Duration</div><div className="detail-value">{appt.duration_minutes} minutes</div></div>
          <div className="detail-item"><div className="detail-label">Patient</div><div className="detail-value">{appt.patient_name}</div></div>
          <div className="detail-item"><div className="detail-label">Provider</div><div className="detail-value">{appt.provider_name}</div></div>
          <div className="detail-item"><div className="detail-label">Reason</div><div className="detail-value">{appt.reason || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Notes</div><div className="detail-value">{appt.notes || '-'}</div></div>
          {appt.cancellation_reason && <div className="detail-item"><div className="detail-label">Cancellation Reason</div><div className="detail-value">{appt.cancellation_reason}</div></div>}
        </div>
        <div className="detail-section">
          <div className="detail-section-title">Update Status</div>
          <select className="form-select" style={{ maxWidth: '200px' }} value={appt.status} onChange={e => handleStatusChange(e.target.value as AppointmentResponse['status'])}>
            {APPOINTMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="detail-section">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(appt.created_at).toLocaleString()}</div></div>
            <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(appt.updated_at).toLocaleString()}</div></div>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Edit Appointment</div>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">Date & Time</label><input type="datetime-local" className="form-input" value={form.scheduled_at || ''} onChange={e => setForm(f => ({ ...f, scheduled_at: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Duration (min)</label><input type="number" className="form-input" value={form.duration_minutes || 30} onChange={e => setForm(f => ({ ...f, duration_minutes: Number(e.target.value) }))} min={15} max={480} /></div>
              </div>
              <div className="form-group"><label className="form-label">Type</label><select className="form-select" value={form.appointment_type || 'in_person'} onChange={e => setForm(f => ({ ...f, appointment_type: e.target.value as AppointmentUpdate['appointment_type'] }))}>{APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Reason</label><textarea className="form-textarea" value={form.reason || ''} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleSubmit}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}