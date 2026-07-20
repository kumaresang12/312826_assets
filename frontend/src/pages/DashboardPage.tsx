import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_appointments, get_patients, create_patient } from '../api-client';
import type { AppointmentResponse, PatientResponse, PatientRequest, Gender } from '../types';
import { GENDER_OPTIONS } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [todayAppointments, setTodayAppointments] = useState<AppointmentResponse[]>([]);
  const [recentPatients, setRecentPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<PatientRequest>({
    first_name: '',
    last_name: '',
    middle_name: null,
    date_of_birth: '',
    gender: null,
    phone: '',
    email: '',
    address_line1: null,
    address_line2: null,
    city: null,
    state: null,
    zip_code: null,
    insurance_carrier: null,
    insurance_policy_number: null,
    emergency_contact_name: null,
    emergency_contact_phone: null,
    emergency_contact_relationship: null,
  });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const today = new Date().toISOString().split('T')[0];
      
      const [appointmentsRes, patientsRes] = await Promise.all([
        get_appointments({ date_from: today, date_to: today, page_size: 10 }),
        get_patients({ page_size: 5 })
      ]);
      
      setTodayAppointments(appointmentsRes.appointments);
      setRecentPatients(patientsRes.patients);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setCreating(true);
      await create_patient(form);
      setShowCreateModal(false);
      setForm({
        first_name: '',
        last_name: '',
        middle_name: null,
        date_of_birth: '',
        gender: null,
        phone: '',
        email: '',
        address_line1: null,
        address_line2: null,
        city: null,
        state: null,
        zip_code: null,
        insurance_carrier: null,
        insurance_policy_number: null,
        emergency_contact_name: null,
        emergency_contact_phone: null,
        emergency_contact_relationship: null,
      });
      setToast('Patient created successfully');
      loadDashboardData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setCreating(false);
    }
  };

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">Error: {error}</div>;

  return (
    <div>
      <div className="stats-grid">
        <div 
          className="stat-card"
          onClick={() => navigate(`/appointments?date_from=${new Date().toISOString().split('T')[0]}&date_to=${new Date().toISOString().split('T')[0]}`)}
        >
          <div className="stat-value">{todayAppointments.length}</div>
          <div className="stat-label">Today's Appointments</div>
        </div>
        
        <div 
          className="stat-card"
          onClick={() => navigate('/patients')}
        >
          <div className="stat-value">{recentPatients.length}</div>
          <div className="stat-label">Recent Patients</div>
        </div>
        
        <div className="stat-card">
          <button 
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
            style={{ width: '100%' }}
          >
            + New Patient
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Today's Appointments</h2>
        </div>
        <div className="card-body">
          {todayAppointments.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {todayAppointments.map((appointment) => (
                <div 
                  key={appointment.id}
                  style={{ 
                    padding: '1rem', 
                    backgroundColor: 'var(--gray-50)', 
                    borderRadius: '0.5rem',
                    cursor: 'pointer'
                  }}
                  onClick={() => navigate(`/appointments/${appointment.id}`)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontWeight: '600' }}>
                        {appointment.appointment_time} - {appointment.patient_name}
                      </div>
                      <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>
                        {appointment.provider_name} • {appointment.appointment_type}
                      </div>
                    </div>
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
              ))}
            </div>
          ) : (
            <div className="empty-state">No appointments scheduled for today</div>
          )}
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">New Patient</h3>
              <button 
                className="modal-close" 
                onClick={() => setShowCreateModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreatePatient}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={form.first_name}
                    onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={form.last_name}
                    onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth *</label>
                  <input 
                    type="date"
                    className="form-input"
                    value={form.date_of_birth}
                    onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select 
                    className="form-select"
                    value={form.gender || ''}
                    onChange={(e) => setForm({ ...form, gender: (e.target.value as Gender) || null })}
                  >
                    <option value="">Select gender</option>
                    {GENDER_OPTIONS.map(option => (
                      <option key={option} value={option}>
                        {option === 'prefer_not_to_say' ? 'Prefer not to say' : 
                         option.charAt(0).toUpperCase() + option.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input 
                    type="tel"
                    className="form-input"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input 
                    type="email"
                    className="form-input"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={creating}
                >
                  {creating ? 'Creating...' : 'Create Patient'}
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