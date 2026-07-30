import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_appointment, cancel_appointment } from '../api-client';
import type { AppointmentResponse, AppointmentCancelRequest } from '../types';
export default function CancelPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [appointment, setAppointment] = useState<AppointmentResponse | null>(null);
  const [form, setForm] = useState<AppointmentCancelRequest>({ cancellation_reason: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const a = await get_appointment(id);
        setAppointment(a);
      } catch (e) {
        showToast((e as Error).message, 'error');
        navigate('/appointments');
      }
    };
    load();
  }, [id, navigate]);
  const handleCancel = async () => {
    if (!id || !form.cancellation_reason.trim()) {
      showToast('Cancellation reason is required', 'error');
      return;
    }
    setSaving(true);
    try {
      await cancel_appointment(id, form);
      showToast('Appointment cancelled', 'success');
      setTimeout(() => navigate('/appointments'), 1000);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  if (!appointment) {
    return <div className="loading">Loading...</div>;
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Cancel Appointment</h1>
      </div>
      <div className="card">
        <div className="detail-header">
          <div>
            <h2>{appointment.appointment_date} at {appointment.start_time}</h2>
            <p style={{ color: 'var(--gray-500)', marginTop: '0.25rem' }}>{appointment.patient_name} with {appointment.provider_name}</p>
          </div>
          <button className="btn btn-secondary" onClick={() => navigate(`/appointments/${id}`)}>← Back</button>
        </div>
        <div style={{ marginTop: '1.5rem' }}>
          <div className="form-group">
            <label className="form-label required">Cancellation Reason</label>
            <textarea
              className="form-textarea"
              placeholder="Please provide a reason for cancellation..."
              value={form.cancellation_reason}
              onChange={e => setForm({ cancellation_reason: e.target.value })}
              rows={4}
            />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
            <button className="btn btn-secondary" onClick={() => navigate(`/appointments/${id}`)}>Go Back</button>
            <button className="btn btn-danger" onClick={handleCancel} disabled={saving}>{saving ? 'Cancelling...' : 'Confirm Cancellation'}</button>
          </div>
        </div>
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}