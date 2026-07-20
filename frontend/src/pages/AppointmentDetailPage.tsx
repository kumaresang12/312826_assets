import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_appointment, update_appointment, get_providers, get_patients } from '../api-client';
import type { AppointmentResponse, AppointmentRequest, ProviderResponse, PatientResponse } from '../types';
import { APPOINTMENT_TYPE_OPTIONS } from '../types';

export default function AppointmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [appointment, setAppointment] = useState<AppointmentResponse | null>(null);
  const [providers, setProviders] = useState<ProviderResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<AppointmentRequest>({
    patient_id: '',
    provider_id: '',
    appointment_date: '',
    appointment_time: '',
    duration_minutes: 30,
    appointment_type: 'routine',
    reason: null,
    notes: null,
  });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadData(id);
    }
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadData = async (appointmentId: string) => {
    try {
      setLoading(true);
      const [appointmentRes, providersRes, patientsRes] = await Promise.all([
        get_appointment(appointmentId),
        get_providers({ page_size: 100 }),
        get_patients({ page_size: 100 })
      ]);
      setAppointment(appointmentRes);
      setProviders(providersRes.providers);
      setPatients(patientsRes.patients);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const openEditModal = () => {
    if (!appointment) return;
    setForm({
      patient_id: appointment.patient_id,
      provider_id: appointment.provider_id,
      appointment_date: appointment.appointment_date,
      appointment_time: appointment.appointment_time,
      duration_minutes: appointment.duration_minutes,
      appointment_type: appointment.appointment_type,
      reason: appointment.reason,
      notes: appointment.notes,
    });
    setShowEditModal(true);
  };

  const handleEditAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appointment) return;
    
    try {
      setSubmitting(true);
      const updatedAppointment = await update_appointment(appointment.id, form);
      setAppointment(updatedAppointment);
      setShowEditModal(false);
      setToast('Appointment updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':');
    const hour12 = Number(hours) % 12 || 12;
    const ampm = Number(hours) >= 12 ? 'PM' : 'AM';
    return `${hour12}:${minutes} ${ampm}`;
  };

  const generateTimeSlots = () => {
    const slots = [];
    for (let hour = 8; hour < 18; hour++) {
      for (let minute = 0; minute < 60; minute += 15) {
        const time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        slots.push(time);
      }
    }
    return slots;
  };

  if (loading) return <div className="loading">Loading appointment...</div>;
  if (error) return <div className="error">Error: {error}</div>;
  if (!appointment) return <div className="error">Appointment not found</div>;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem' }}>
        <h1>Appointment Details</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button 
            className="btn btn-secondary"
            onClick={() => navigate(-1)}
          >
            Back
          </button>
          <button 
            className="btn btn-primary"
            onClick={openEditModal}
          >
            Edit
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Appointment Information</h2>
        </div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Date & Time</div>
              <div className="detail-value">
                {appointment.appointment_date} at {formatTime(appointment.appointment_time)}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Duration</div>
              <div className="detail-value">{appointment.duration_minutes} minutes</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Patient</div>
              <div className="detail-value">{appointment.patient_name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Provider</div>
              <div className="detail-value">{appointment.provider_name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Type</div>
              <div className="detail-value">{appointment.appointment_type.replace('_', ' ')}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">
                <span className={`badge ${
                  appointment.status === 'scheduled' ? 'badge-blue' :
                  appointment.status === 'confirmed' ? 'badge-green' :
                  appointment.status === 'in_progress' ? 'badge-yellow' :
                  appointment.status === 'completed' ? 'badge-gray' :
                  appointment.status === 'cancelled' ? 'badge-red' : 'badge-orange'
                }`}>
                  {appointment.status.replace('_', ' ')}
                </span>
              </div>
            </div>
            {appointment.reason && (
              <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                <div className="detail-label">Reason</div>
                <div className="detail-value">{appointment.reason}</div>
              </div>
            )}
            {appointment.notes && (
              <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                <div className="detail-label">Notes</div>
                <div className="detail-value">{appointment.notes}</div>
              </div>
            )}
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">
                {new Date(appointment.created_at).toLocaleDateString()}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Last Updated</div>
              <div className="detail-value">
                {new Date(appointment.updated_at).toLocaleDateString()}
              </div>
            </div>
          </div>
        </div>
      </div>

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Appointment</h3>
              <button 
                className="modal-close" 
                onClick={() => setShowEditModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleEditAppointment}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Patient *</label>
                  <select 
                    className="form-select"
                    value={form.patient_id}
                    onChange={(e) => setForm({ ...form, patient_id: e.target.value })}
                    required
                  >
                    <option value="">Select patient</option>
                    {patients.map(patient => (
                      <option key={patient.id} value={patient.id}>
                        {patient.first_name} {patient.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Provider *</label>
                  <select 
                    className="form-select"
                    value={form.provider_id}
                    onChange={(e) => setForm({ ...form, provider_id: e.target.value })}
                    required
                  >
                    <option value="">Select provider</option>
                    {providers.map(provider => (
                      <option key={provider.id} value={provider.id}>
                        {provider.title} {provider.first_name} {provider.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Date *</label>
                  <input 
                    type="date"
                    className="form-input"
                    value={form.appointment_date}
                    onChange={(e) => setForm({ ...form, appointment_date: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Time *</label>
                  <select 
                    className="form-select"
                    value={form.appointment_time}
                    onChange={(e) => setForm({ ...form, appointment_time: e.target.value })}
                    required
                  >
                    <option value="">Select time</option>
                    {generateTimeSlots().map(time => (
                      <option key={time} value={time}>
                        {formatTime(time)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Duration *</label>
                  <select 
                    className="form-select"
                    value={form.duration_minutes}
                    onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })}
                    required
                  >
                    <option value={15}>15 minutes</option>
                    <option value={30}>30 minutes</option>
                    <option value={45}>45 minutes</option>
                    <option value={60}>1 hour</option>
                    <option value={90}>1.5 hours</option>
                    <option value={120}>2 hours</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Type *</label>
                  <select 
                    className="form-select"
                    value={form.appointment_type}
                    onChange={(e) => setForm({ ...form, appointment_type: e.target.value as any })}
                    required
                  >
                    {APPOINTMENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>
                        {type.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Reason</label>
                  <textarea 
                    className="form-textarea"
                    value={form.reason || ''}
                    onChange={(e) => setForm({ ...form, reason: e.target.value || null })}
                    placeholder="Reason for visit..."
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea 
                    className="form-textarea"
                    value={form.notes || ''}
                    onChange={(e) => setForm({ ...form, notes: e.target.value || null })}
                    placeholder="Additional notes..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Updating...' : 'Update Appointment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}