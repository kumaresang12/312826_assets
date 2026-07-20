import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { Appointment, CreateAppointmentRequest, UpdateAppointmentRequest, AppointmentListParams, Patient, APPOINTMENT_STATUS_OPTIONS } from '../types'
import { get_appointments, create_appointment, update_appointment, delete_appointment, get_patients } from '../api-client'

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [filters, setFilters] = useState<AppointmentListParams>({});
  const [formData, setFormData] = useState<CreateAppointmentRequest>({
    patient_id: '',
    appointment_date: '',
    duration_minutes: 30,
    doctor_name: '',
    purpose: '',
    notes: '',
  });

  useEffect(() => {
    loadAppointments();
    loadPatients();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadAppointments = async () => {
    setLoading(true);
    try {
      const response = await get_appointments(filters);
      setAppointments(response.data);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadPatients = async () => {
    try {
      const response = await get_patients();
      setPatients(response.data);
    } catch (err) {
      console.error('Failed to load patients:', err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingAppointment) {
        const updated = await update_appointment(editingAppointment.id, formData as UpdateAppointmentRequest);
        setAppointments(prev => prev.map(a => a.id === updated.id ? updated : a));
        setToast('Appointment updated successfully');
      } else {
        const created = await create_appointment(formData);
        setAppointments(prev => [...prev, created]);
        setToast('Appointment created successfully');
      }
      setShowModal(false);
      setEditingAppointment(null);
      resetForm();
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = (appointment: Appointment) => {
    setEditingAppointment(appointment);
    setFormData({
      patient_id: appointment.patient_id,
      appointment_date: appointment.appointment_date,
      duration_minutes: appointment.duration_minutes,
      doctor_name: appointment.doctor_name,
      purpose: appointment.purpose || '',
      notes: appointment.notes || '',
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this appointment?')) return;
    try {
      await delete_appointment(id);
      setAppointments(prev => prev.filter(a => a.id !== id));
      setToast('Appointment deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStatusUpdate = async (appointment: Appointment, newStatus: 'scheduled' | 'completed' | 'cancelled' | 'no-show') => {
    try {
      const updated = await update_appointment(appointment.id, { status: newStatus });
      setAppointments(prev => prev.map(a => a.id === updated.id ? updated : a));
      setToast('Status updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const resetForm = () => {
    setFormData({
      patient_id: '',
      appointment_date: '',
      duration_minutes: 30,
      doctor_name: '',
      purpose: '',
      notes: '',
    });
  };

  const columns: Column<Appointment>[] = [
    {
      key: 'appointment_date',
      header: 'Date & Time',
      render: (value) => new Date(String(value)).toLocaleString(),
    },
    { key: 'patient_name', header: 'Patient' },
    { key: 'doctor_name', header: 'Doctor' },
    { key: 'purpose', header: 'Purpose' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          value={String(value)}
          onChange={(e) => handleStatusUpdate(row, e.target.value as 'scheduled' | 'completed' | 'cancelled' | 'no-show')}
          className={`status-pill status-${value}`}
        >
          {APPOINTMENT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      ),
    },
    {
      key: 'duration_minutes',
      header: 'Duration',
      render: (value) => `${value} min`,
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm" onClick={() => handleEdit(row)}>Edit</button>
          <button className="action-btn action-btn-danger" onClick={() => handleDelete(row.id)}>×</button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointments</h1>
        <button className="btn" onClick={() => setShowModal(true)}>+ Add Appointment</button>
      </div>

      <div className="card">
        <div className="filters">
          <div className="form-group">
            <select
              className="form-select"
              value={filters.patient_id || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, patient_id: e.target.value || undefined }))}
            >
              <option value="">All Patients</option>
              {patients.map(patient => (
                <option key={patient.id} value={patient.id}>
                  {patient.last_name}, {patient.first_name} ({patient.patient_number})
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <select
              className="form-select"
              value={filters.status || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as 'scheduled' | 'completed' | 'cancelled' | 'no-show' || undefined }))}
            >
              <option value="">All Status</option>
              {APPOINTMENT_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <input
              type="date"
              className="form-input"
              placeholder="From Date"
              value={filters.date_from || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, date_from: e.target.value || undefined }))}
            />
          </div>
          <div className="form-group">
            <input
              type="date"
              className="form-input"
              placeholder="To Date"
              value={filters.date_to || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, date_to: e.target.value || undefined }))}
            />
          </div>
        </div>

        {error && <div className="error">{error}</div>}
        {loading ? (
          <div className="loading">Loading appointments...</div>
        ) : (
          <DataTable data={appointments} columns={columns} emptyMessage="No appointments found" />
        )}
      </div>

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">{editingAppointment ? 'Edit Appointment' : 'Create Appointment'}</h2>
              <button className="modal-close" onClick={() => { setShowModal(false); setEditingAppointment(null); resetForm(); }}>×</button>
            </div>
            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-group">
                <label className="form-label">Patient *</label>
                <select
                  className="form-select"
                  value={formData.patient_id}
                  onChange={(e) => setFormData(prev => ({ ...prev, patient_id: e.target.value }))}
                  required
                >
                  <option value="">Select Patient</option>
                  {patients.map(patient => (
                    <option key={patient.id} value={patient.id}>
                      {patient.last_name}, {patient.first_name} ({patient.patient_number})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Date & Time *</label>
                <input
                  type="datetime-local"
                  className="form-input"
                  value={formData.appointment_date}
                  onChange={(e) => setFormData(prev => ({ ...prev, appointment_date: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Duration (minutes) *</label>
                <input
                  type="number"
                  className="form-input"
                  value={formData.duration_minutes}
                  onChange={(e) => setFormData(prev => ({ ...prev, duration_minutes: Number(e.target.value) }))}
                  min="15"
                  max="240"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Doctor Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.doctor_name}
                  onChange={(e) => setFormData(prev => ({ ...prev, doctor_name: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Purpose</label>
                <textarea
                  className="form-textarea"
                  value={formData.purpose}
                  onChange={(e) => setFormData(prev => ({ ...prev, purpose: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  value={formData.notes}
                  onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => { setShowModal(false); setEditingAppointment(null); resetForm(); }}>Cancel</button>
                <button type="submit" className="btn">{editingAppointment ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">{toast}</div>
      )}
    </div>
  );
}