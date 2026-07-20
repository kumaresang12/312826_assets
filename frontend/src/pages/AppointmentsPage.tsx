import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { get_appointments, get_providers, get_patients, create_appointment, update_appointment, delete_appointment } from '../api-client';
import type { AppointmentResponse, AppointmentRequest, AppointmentListParams, ProviderResponse, PatientResponse } from '../types';
import { APPOINTMENT_TYPE_OPTIONS, APPOINTMENT_STATUS_OPTIONS } from '../types';

export default function AppointmentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [providers, setProviders] = useState<ProviderResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<AppointmentListParams>({
    date_from: searchParams.get('date_from') || undefined,
    date_to: searchParams.get('date_to') || undefined,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<AppointmentResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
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
    loadData();
  }, []);

  useEffect(() => {
    loadAppointments();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [providersRes, patientsRes] = await Promise.all([
        get_providers({ page_size: 100 }),
        get_patients({ page_size: 100 })
      ]);
      setProviders(providersRes.providers);
      setPatients(patientsRes.patients);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadAppointments = async () => {
    try {
      const response = await get_appointments({ ...filters, page_size: 100 });
      setAppointments(response.appointments);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleStatusFilter = (status: string, checked: boolean) => {
    const currentStatuses = filters.status || [];
    const newStatuses = checked 
      ? [...currentStatuses, status as any]
      : currentStatuses.filter(s => s !== status);
    
    setFilters({ 
      ...filters, 
      status: newStatuses.length > 0 ? newStatuses : undefined 
    });
  };

  const handleCreateAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const newAppointment = await create_appointment(form);
      setAppointments([newAppointment, ...appointments]);
      setShowCreateModal(false);
      resetForm();
      setToast('Appointment created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAppointment) return;
    
    try {
      setSubmitting(true);
      const updatedAppointment = await update_appointment(editingAppointment.id, form);
      setAppointments(appointments.map(a => a.id === editingAppointment.id ? updatedAppointment : a));
      setShowEditModal(false);
      setEditingAppointment(null);
      resetForm();
      setToast('Appointment updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteAppointment = async (id: string) => {
    if (!window.confirm('Are you sure you want to cancel this appointment?')) return;
    
    try {
      setDeletingId(id);
      await delete_appointment(id);
      setAppointments(appointments.filter(a => a.id !== id));
      setToast('Appointment cancelled successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setDeletingId(null);
    }
  };

  const openEditModal = (appointment: AppointmentResponse) => {
    setEditingAppointment(appointment);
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

  const resetForm = () => {
    setForm({
      patient_id: '',
      provider_id: '',
      appointment_date: '',
      appointment_time: '',
      duration_minutes: 30,
      appointment_type: 'routine',
      reason: null,
      notes: null,
    });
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

  if (loading) return <div className="loading">Loading appointments...</div>;
  if (error) return <div className="error">Error: {error}</div>;

  return (
    <div>
      <div className="filters">
        <div className="filter-group">
          <label className="form-label">Provider</label>
          <select 
            className="form-select"
            value={filters.provider_id || ''}
            onChange={(e) => setFilters({ ...filters, provider_id: e.target.value || undefined })}
          >
            <option value="">All providers</option>
            {providers.map(provider => (
              <option key={provider.id} value={provider.id}>
                {provider.title} {provider.first_name} {provider.last_name}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="form-label">Date From</label>
          <input 
            type="date"
            className="form-input"
            value={filters.date_from || ''}
            onChange={(e) => setFilters({ ...filters, date_from: e.target.value || undefined })}
          />
        </div>
        <div className="filter-group">
          <label className="form-label">Date To</label>
          <input 
            type="date"
            className="form-input"
            value={filters.date_to || ''}
            onChange={(e) => setFilters({ ...filters, date_to: e.target.value || undefined })}
          />
        </div>
        <div className="filter-group">
          <label className="form-label">Status</label>
          <div className="checkbox-group">
            {APPOINTMENT_STATUS_OPTIONS.map(status => (
              <div key={status} className="checkbox-item">
                <input
                  type="checkbox"
                  checked={(filters.status || []).includes(status)}
                  onChange={(e) => handleStatusFilter(status, e.target.checked)}
                />
                <label>{status.replace('_', ' ')}</label>
              </div>
            ))}
          </div>
        </div>
        <div style={{ marginLeft: 'auto' }}>
          <button 
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + Schedule Appointment
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Appointments</h2>
        </div>
        <div className="card-body">
          {appointments.length > 0 ? (
            <div style={{ display: 'grid', gap: '1rem' }}>
              {appointments.map((appointment) => (
                <div 
                  key={appointment.id}
                  style={{ 
                    padding: '1.5rem', 
                    backgroundColor: 'var(--gray-50)', 
                    borderRadius: '0.75rem',
                    border: '1px solid var(--gray-200)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                    <div 
                      style={{ cursor: 'pointer' }}
                      onClick={() => navigate(`/appointments/${appointment.id}`)}
                    >
                      <div style={{ fontWeight: '600', marginBottom: '0.5rem' }}>
                        {appointment.appointment_date} at {formatTime(appointment.appointment_time)}
                      </div>
                      <div style={{ marginBottom: '0.5rem' }}>
                        <strong>Patient:</strong> {appointment.patient_name}
                      </div>
                      <div style={{ marginBottom: '0.5rem' }}>
                        <strong>Provider:</strong> {appointment.provider_name}
                      </div>
                      <div style={{ marginBottom: '0.5rem' }}>
                        <strong>Type:</strong> {appointment.appointment_type.replace('_', ' ')}
                      </div>
                      {appointment.reason && (
                        <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>
                          {appointment.reason}
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <span className={`badge ${
                        appointment.status === 'scheduled' ? 'badge-blue' :
                        appointment.status === 'confirmed' ? 'badge-green' :
                        appointment.status === 'in_progress' ? 'badge-yellow' :
                        appointment.status === 'completed' ? 'badge-gray' :
                        appointment.status === 'cancelled' ? 'badge-red' : 'badge-orange'
                      }`}>
                        {appointment.status.replace('_', ' ')}
                      </span>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button 
                          className="btn btn-sm btn-secondary"
                          onClick={() => openEditModal(appointment)}
                        >
                          Edit
                        </button>
                        <button 
                          className="btn btn-sm btn-danger"
                          onClick={() => handleDeleteAppointment(appointment.id)}
                          disabled={deletingId === appointment.id}
                        >
                          {deletingId === appointment.id ? 'Cancelling...' : 'Cancel'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">No appointments found</div>
          )}
        </div>
      </div>

      {(showCreateModal || showEditModal) && (
        <div className="modal-overlay" onClick={() => {
          setShowCreateModal(false);
          setShowEditModal(false);
          setEditingAppointment(null);
        }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {showCreateModal ? 'Schedule Appointment' : 'Edit Appointment'}
              </h3>
              <button 
                className="modal-close" 
                onClick={() => {
                  setShowCreateModal(false);
                  setShowEditModal(false);
                  setEditingAppointment(null);
                }}
              >
                ×
              </button>
            </div>
            <form onSubmit={showCreateModal ? handleCreateAppointment : handleEditAppointment}>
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
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowCreateModal(false);
                    setShowEditModal(false);
                    setEditingAppointment(null);
                  }}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Saving...' : (showCreateModal ? 'Schedule' : 'Update')}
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