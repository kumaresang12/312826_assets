import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_appointment, update_appointment, cancel_appointment } from '../api-client';
import type { AppointmentResponse, AppointmentUpdateRequest } from '../types';
import { APPOINTMENT_STATUS_OPTIONS, APPOINTMENT_TYPE_OPTIONS } from '../types';
function formatDateTime(d: string) {
  return new Date(d).toLocaleString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}
function getStatusPill(status: string) {
  const colors: Record<string, string> = { scheduled: 'pill-blue', confirmed: 'pill-cyan', checked_in: 'pill-yellow', in_progress: 'pill-orange', completed: 'pill-green', cancelled: 'pill-red', no_show: 'pill-gray' };
  return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
}
function getTypePill(type: string) {
  const colors: Record<string, string> = { in_person: 'pill-blue', telehealth: 'pill-purple', follow_up: 'pill-teal', new_patient: 'pill-green' };
  return <span className={`pill ${colors[type] || 'pill-gray'}`}>{type.replace('_', ' ')}</span>;
}
export default function AppointmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [appt, setAppt] = useState<AppointmentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<AppointmentUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_appointment(id);
      setAppt(data);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleEdit = () => {
    if (!appt) return;
    setForm({ scheduled_at: appt.scheduled_at.slice(0, 16), duration_minutes: appt.duration_minutes, appointment_type: appt.appointment_type, status: appt.status, reason: appt.reason, notes: appt.notes });
    setShowModal(true);
  };
  const handleCancel = async () => {
    if (!id || !window.confirm('Cancel this appointment?')) return;
    try {
      await cancel_appointment(id);
      setToast({ msg: 'Appointment cancelled', type: 'success' });
      navigate('/appointments');
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      await update_appointment(id, form);
      setToast({ msg: 'Appointment updated', type: 'success' });
      setShowModal(false);
      loadData();
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!appt) return <div className="empty-state"><p>Appointment not found</p></div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">Appointment Details</h1>
          <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            {getStatusPill(appt.status)}
            {getTypePill(appt.appointment_type)}
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={handleEdit}>Edit</button>
          {appt.status !== 'cancelled' && appt.status !== 'completed' && (
            <button className="btn btn-danger" onClick={handleCancel}>Cancel</button>
          )}
        </div>
      </div>
      <div className="card">
        <h3 className="section-title">Schedule</h3>
        <div className="detail-grid">
          <div className="detail-field"><div className="detail-label">Date & Time</div><div className="detail-value">{formatDateTime(appt.scheduled_at)}</div></div>
          <div className="detail-field"><div className="detail-label">Duration</div><div className="detail-value">{appt.duration_minutes} minutes</div></div>
          <div className="detail-field"><div className="detail-label">Type</div><div className="detail-value">{getTypePill(appt.appointment_type)}</div></div>
          <div className="detail-field"><div className="detail-label">Status</div><div className="detail-value">{getStatusPill(appt.status)}</div></div>
        </div>
        <h3 className="section-title">Patient</h3>
        <div className="detail-grid">
          <div className="detail-field"><div className="detail-label">Name</div><div className="detail-value">{appt.patient_name}</div></div>
          <div className="detail-field"><div className="detail-label">MRN</div><div className="detail-value">{appt.patient_mrn}</div></div>
        </div>
        <h3 className="section-title">Provider</h3>
        <div className="detail-grid">
          <div className="detail-field"><div className="detail-label">Name</div><div className="detail-value">Dr. {appt.provider_name}</div></div>
        </div>
        <h3 className="section-title">Details</h3>
        <div className="detail-field" style={{ marginBottom: '1rem' }}><div className="detail-label">Reason</div><div className="detail-value">{appt.reason || '-'}</div></div>
        <div className="detail-field"><div className="detail-label">Notes</div><div className="detail-value" style={{ whiteSpace: 'pre-wrap' }}>{appt.notes || '-'}</div></div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Appointment</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Date & Time</label>
                    <input className="form-input" type="datetime-local" value={form.scheduled_at || ''} onChange={e => setForm(f => ({ ...f, scheduled_at: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Duration (min)</label>
                    <input className="form-input" type="number" min={15} max={240} value={form.duration_minutes || ''} onChange={e => setForm(f => ({ ...f, duration_minutes: Number(e.target.value) }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Type</label>
                    <select className="form-select" value={form.appointment_type || ''} onChange={e => setForm(f => ({ ...f, appointment_type: e.target.value as AppointmentUpdateRequest['appointment_type'] }))}>
                      {APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as AppointmentUpdateRequest['status'] }))}>
                      {APPOINTMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Reason</label>
                  <textarea className="form-textarea" value={form.reason || ''} onChange={e => setForm(f => ({ ...f, reason: e.target.value || undefined }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || undefined }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}