import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_appointments, create_appointment, update_appointment, delete_appointment, get_patients, get_doctors } from '../api-client';
import type { AppointmentResponse, AppointmentRequest, AppointmentListParams, PatientResponse, DoctorResponse } from '../types';
import { APPOINTMENT_STATUS_OPTIONS, CONSULTATION_TYPE_OPTIONS } from '../types';

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [doctors, setDoctors] = useState<DoctorResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AppointmentListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<AppointmentResponse | null>(null);
  const [form, setForm] = useState<AppointmentRequest>({
    patient_id: '',
    doctor_id: '',
    appointment_date: '',
    appointment_time: '',
    consultation_type: 'general',
    duration_minutes: 30,
    status: 'scheduled'
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async (params: AppointmentListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_appointments(params);
      setAppointments(response.appointments);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadPatients = async () => {
    try {
      const response = await get_patients();
      setPatients(response.patients);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const loadDoctors = async () => {
    try {
      const response = await get_doctors();
      setDoctors(response.doctors);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    loadPatients();
    loadDoctors();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingAppointment) {
        const updated = await update_appointment(editingAppointment.id, form);
        setAppointments(appointments.map(a => a.id === updated.id ? updated : a));
        setToast('Appointment updated successfully');
      } else {
        const created = await create_appointment(form);
        setAppointments([...appointments, created]);
        setToast('Appointment created successfully');
      }
      setShowModal(false);
      setEditingAppointment(null);
      setForm({
        patient_id: '',
        doctor_id: '',
        appointment_date: '',
        appointment_time: '',
        consultation_type: 'general',
        duration_minutes: 30,
        status: 'scheduled'
      });
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEdit = (appointment: AppointmentResponse) => {
    setEditingAppointment(appointment);
    setForm({
      patient_id: appointment.patient_id,
      doctor_id: appointment.doctor_id,
      appointment_date: appointment.appointment_date,
      appointment_time: appointment.appointment_time,
      consultation_type: appointment.consultation_type,
      duration_minutes: appointment.duration_minutes,
      reason: appointment.reason,
      notes: appointment.notes,
      status: appointment.status
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this appointment?')) return;
    try {
      await delete_appointment(id);
      setAppointments(appointments.filter(a => a.id !== id));
      setToast('Appointment deleted successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const columns: Column<AppointmentResponse>[] = [
    { key: 'appointment_number', header: 'Appointment #', render: (value) => <span className="monospace">{value}</span> },
    { key: 'patient_name', header: 'Patient Name' },
    { key: 'doctor_name', header: 'Doctor Name' },
    { key: 'appointment_date', header: 'Date' },
    { key: 'appointment_time', header: 'Time' },
    { key: 'consultation_type', header: 'Type', render: (value) => <span className={`status-pill status-${value}`}>{value}</span> },
    { key: 'status', header: 'Status', render: (value) => <span className={`status-pill status-${value}`}>{value}</span> },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button onClick={() => handleEdit(row)} className="btn btn-secondary btn-sm">Edit</button>
          <button onClick={() => handleDelete(row.id)} className="btn btn-secondary btn-sm">Delete</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointments</h1>
        <p className="page-subtitle">Manage patient appointments</p>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any || undefined })}
          >
            <option value="">All</option>
            {APPOINTMENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Date From</label>
          <input
            type="date"
            className="form-input"
            value={filters.date_from || ''}
            onChange={(e) => setFilters({ ...filters, date_from: e.target.value || undefined })}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Date To</label>
          <input
            type="date"
            className="form-input"
            value={filters.date_to || ''}
            onChange={(e) => setFilters({ ...filters, date_to: e.target.value || undefined })}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Type</label>
          <select
            className="form-select"
            value={filters.consultation_type || ''}
            onChange={(e) => setFilters({ ...filters, consultation_type: e.target.value as any || undefined })}
          >
            <option value="">All</option>
            {CONSULTATION_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        <button onClick={() => setShowModal(true)} className="btn btn-primary">
          Schedule Appointment
        </button>
      </div>

      {loading ? (
        <div className="loading">Loading appointments...</div>
      ) : (
        <DataTable data={appointments} columns={columns} />
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingAppointment ? 'Edit Appointment' : 'Schedule Appointment'}</h2>
              <button onClick={() => setShowModal(false)} className="btn btn-secondary btn-sm">×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Patient *</label>
                    <select
                      className="form-select"
                      required
                      value={form.patient_id}
                      onChange={(e) => setForm({ ...form, patient_id: e.target.value })}
                    >
                      <option value="">Select Patient</option>
                      {patients.map(patient => (
                        <option key={patient.id} value={patient.id}>
                          {patient.first_name} {patient.last_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Doctor *</label>
                    <select
                      className="form-select"
                      required
                      value={form.doctor_id}
                      onChange={(e) => setForm({ ...form, doctor_id: e.target.value })}
                    >
                      <option value="">Select Doctor</option>
                      {doctors.map(doctor => (
                        <option key={doctor.id} value={doctor.id}>
                          {doctor.first_name} {doctor.last_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date *</label>
                    <input
                      type="date"
                      className="form-input"
                      required
                      value={form.appointment_date}
                      onChange={(e) => setForm({ ...form, appointment_date: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Time *</label>
                    <input
                      type="time"
                      className="form-input"
                      required
                      value={form.appointment_time}
                      onChange={(e) => setForm({ ...form, appointment_time: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Type *</label>
                    <select
                      className="form-select"
                      required
                      value={form.consultation_type}
                      onChange={(e) => setForm({ ...form, consultation_type: e.target.value as any })}
                    >
                      {CONSULTATION_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Duration (minutes)</label>
                    <input
                      type="number"
                      className="form-input"
                      min="15"
                      max="180"
                      value={form.duration_minutes}
                      onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })}
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Reason</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.reason || ''}
                      onChange={(e) => setForm({ ...form, reason: e.target.value || undefined })}
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Notes</label>
                    <textarea
                      className="form-input"
                      rows={3}
                      value={form.notes || ''}
                      onChange={(e) => setForm({ ...form, notes: e.target.value || undefined })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                    >
                      {APPOINTMENT_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">Cancel</button>
                <button type="submit" className="btn btn-primary">{editingAppointment ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}