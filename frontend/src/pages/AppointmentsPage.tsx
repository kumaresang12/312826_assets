import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_appointments, create_appointment, update_appointment, get_patients, get_staff } from '../api-client';
import type { AppointmentResponse, AppointmentRequest, AppointmentListParams, PatientResponse, StaffResponse } from '../types';
import { APPOINTMENT_STATUS_OPTIONS } from '../types';

export default function AppointmentsPage() {
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<AppointmentListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<AppointmentResponse | null>(null);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [doctors, setDoctors] = useState<StaffResponse[]>([]);
  const [form, setForm] = useState<AppointmentRequest>({
    patient_id: '',
    doctor_id: '',
    appointment_date: '',
    appointment_type: '',
    duration_minutes: 30,
    notes: '',
    status: 'scheduled'
  });
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadAppointments = async (params: AppointmentListParams = {}) => {
    setLoading(true);
    try {
      const response = await get_appointments({ ...params, page });
      setAppointments(response.appointments);
      setTotal(response.total);
    } catch (error) {
      setToast((error as Error).message);
    }
    setLoading(false);
  };

  const loadPatients = async () => {
    try {
      const response = await get_patients({ page_size: 1000 });
      setPatients(response.patients);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const loadDoctors = async () => {
    try {
      const response = await get_staff({ role: 'doctor', page_size: 1000 });
      setDoctors(response.staff);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  useEffect(() => {
    loadAppointments(filters);
  }, [filters, page]);

  useEffect(() => {
    loadPatients();
    loadDoctors();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof AppointmentListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
    setPage(1);
  };

  const handleCreateAppointment = () => {
    setEditingAppointment(null);
    setForm({
      patient_id: '',
      doctor_id: '',
      appointment_date: '',
      appointment_type: '',
      duration_minutes: 30,
      notes: '',
      status: 'scheduled'
    });
    setShowModal(true);
  };

  const handleEditAppointment = (appointment: AppointmentResponse) => {
    setEditingAppointment(appointment);
    setForm({
      patient_id: appointment.patient_id,
      doctor_id: appointment.doctor_id,
      appointment_date: appointment.appointment_date,
      appointment_type: appointment.appointment_type,
      duration_minutes: appointment.duration_minutes,
      notes: appointment.notes || '',
      status: appointment.status
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingAppointment) {
        const updated = await update_appointment(editingAppointment.id, form);
        setAppointments(prev => prev.map(a => a.id === updated.id ? updated : a));
        setToast('Appointment updated successfully');
      } else {
        const created = await create_appointment(form);
        setAppointments(prev => [created, ...prev]);
        setToast('Appointment created successfully');
      }
      setShowModal(false);
    } catch (error) {
      setToast((error as Error).message);
    }
    setSubmitting(false);
  };

  const handleStatusChange = async (appointment: AppointmentResponse, status: string) => {
    try {
      const updated = await update_appointment(appointment.id, { 
        ...appointment, 
        status: status as 'scheduled' | 'completed' | 'cancelled' | 'no_show' 
      });
      setAppointments(prev => prev.map(a => a.id === updated.id ? updated : a));
      setToast('Status updated');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const columns: Column<AppointmentResponse>[] = [
    {
      key: 'appointment_date',
      header: 'Date & Time',
      render: (value) => new Date(String(value)).toLocaleString()
    },
    { key: 'patient_name', header: 'Patient' },
    { key: 'doctor_name', header: 'Doctor' },
    { key: 'appointment_type', header: 'Type' },
    { key: 'duration_minutes', header: 'Duration (min)' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          value={String(value)}
          onChange={(e) => handleStatusChange(row, e.target.value)}
          className={`status-pill status-${value}`}
        >
          {APPOINTMENT_STATUS_OPTIONS.map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      )
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn btn-secondary" 
            onClick={() => handleEditAppointment(row)}
          >
            Edit
          </button>
          <button 
            className="btn btn-primary" 
            onClick={() => navigate(`/appointments/${row.id}`)}
          >
            View Details
          </button>
        </div>
      )
    }
  ];

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Appointments</h1>
        <button className="btn btn-primary" onClick={handleCreateAppointment}>
          + Schedule Appointment
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Patient Name</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search by patient name"
            onChange={(e) => handleFilterChange('patient_id', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Doctor</label>
          <select
            className="form-select"
            onChange={(e) => handleFilterChange('doctor_id', e.target.value)}
          >
            <option value="">All Doctors</option>
            {doctors.map(d => (
              <option key={d.id} value={d.id}>{d.first_name} {d.last_name}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All</option>
            {APPOINTMENT_STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Date From</label>
          <input
            type="date"
            className="form-input"
            onChange={(e) => handleFilterChange('date_from', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Date To</label>
          <input
            type="date"
            className="form-input"
            onChange={(e) => handleFilterChange('date_to', e.target.value)}
          />
        </div>
      </div>

      <DataTable data={appointments} columns={columns} loading={loading} />

      <div className="pagination">
        <div className="pagination-info">
          Showing {appointments.length} of {total} appointments
        </div>
        <div className="pagination-controls">
          <button 
            className="btn btn-secondary" 
            disabled={page === 1}
            onClick={() => setPage(p => p - 1)}
          >
            Previous
          </button>
          <span>Page {page}</span>
          <button 
            className="btn btn-secondary" 
            disabled={appointments.length < 20}
            onClick={() => setPage(p => p + 1)}
          >
            Next
          </button>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingAppointment ? 'Edit Appointment' : 'Schedule Appointment'}
              </h3>
              <button 
                className="modal-close" 
                onClick={() => setShowModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-content">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Patient *</label>
                    <select
                      className="form-select"
                      required
                      value={form.patient_id}
                      onChange={(e) => setForm(prev => ({ ...prev, patient_id: e.target.value }))}
                    >
                      <option value="">Select Patient</option>
                      {patients.map(p => (
                        <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Doctor *</label>
                    <select
                      className="form-select"
                      required
                      value={form.doctor_id}
                      onChange={(e) => setForm(prev => ({ ...prev, doctor_id: e.target.value }))}
                    >
                      <option value="">Select Doctor</option>
                      {doctors.map(d => (
                        <option key={d.id} value={d.id}>{d.first_name} {d.last_name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date & Time *</label>
                    <input
                      type="datetime-local"
                      className="form-input"
                      required
                      value={form.appointment_date}
                      onChange={(e) => setForm(prev => ({ ...prev, appointment_date: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Type *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={form.appointment_type}
                      onChange={(e) => setForm(prev => ({ ...prev, appointment_type: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Duration (minutes) *</label>
                    <input
                      type="number"
                      className="form-input"
                      required
                      min="15"
                      max="480"
                      value={form.duration_minutes}
                      onChange={(e) => setForm(prev => ({ ...prev, duration_minutes: Number(e.target.value) }))}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Notes</label>
                    <textarea
                      className="form-textarea"
                      value={form.notes}
                      onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary" 
                  disabled={submitting}
                >
                  {submitting ? 'Saving...' : (editingAppointment ? 'Update' : 'Schedule')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </>
  );
}