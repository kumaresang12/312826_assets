import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { get_appointments, create_appointment, update_appointment, delete_appointment, get_patients, get_clinicians } from '../api-client';
import type { AppointmentResponse, AppointmentCreateRequest, AppointmentUpdateRequest, AppointmentListParams, PatientResponse, ClinicianResponse } from '../types';
import { APPOINTMENT_STATUS_OPTIONS } from '../types';

export default function AppointmentsPage() {
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [clinicians, setClinicians] = useState<ClinicianResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<AppointmentResponse | null>(null);
  const [createForm, setCreateForm] = useState<AppointmentCreateRequest>({
    patient_id: '',
    clinician_id: '',
    appointment_date: '',
    appointment_time: '',
    reason: ''
  });
  const [editForm, setEditForm] = useState<AppointmentUpdateRequest | null>(null);
  const [filters, setFilters] = useState<AppointmentListParams>({});
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);

  useEffect(() => {
    loadData();
    loadPatients();
    loadClinicians();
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
      const data = await get_appointments(filters);
      setAppointments(data.data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadPatients = async () => {
    try {
      const data = await get_patients({ page_size: 100 });
      setPatients(data.data);
    } catch (err) {
      console.error('Failed to load patients:', err);
    }
  };

  const loadClinicians = async () => {
    try {
      const data = await get_clinicians({ page_size: 100 });
      setClinicians(data.data);
    } catch (err) {
      console.error('Failed to load clinicians:', err);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newAppointment = await create_appointment(createForm);
      setAppointments([...appointments, newAppointment]);
      setShowCreateModal(false);
      setCreateForm({
        patient_id: '',
        clinician_id: '',
        appointment_date: '',
        appointment_time: '',
        reason: ''
      });
      setToast('Appointment created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAppointment || !editForm) return;
    try {
      const updatedAppointment = await update_appointment(selectedAppointment.id, editForm);
      setAppointments(appointments.map(a => a.id === selectedAppointment.id ? updatedAppointment : a));
      setShowEditModal(false);
      setSelectedAppointment(null);
      setEditForm(null);
      setToast('Appointment updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (appointment: AppointmentResponse) => {
    if (!window.confirm('Are you sure you want to delete this appointment?')) return;
    try {
      await delete_appointment(appointment.id);
      setAppointments(appointments.filter(a => a.id !== appointment.id));
      setToast('Appointment deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStatusUpdate = async (appointment: AppointmentResponse, newStatus: string) => {
    try {
      const updatedAppointment = await update_appointment(appointment.id, { status: newStatus as any });
      setAppointments(appointments.map(a => a.id === appointment.id ? updatedAppointment : a));
      setToast('Status updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = (appointment: AppointmentResponse) => {
    setSelectedAppointment(appointment);
    setEditForm({
      appointment_date: appointment.appointment_date,
      appointment_time: appointment.appointment_time,
      duration_minutes: appointment.duration_minutes,
      reason: appointment.reason,
      notes: appointment.notes,
      status: appointment.status
    });
    setShowEditModal(true);
  };

  const updateFilters = (newFilters: Partial<AppointmentListParams>) => {
    const updated = { ...filters, ...newFilters };
    if (selectedStatuses.length > 0) {
      updated.status = selectedStatuses;
    }
    setFilters(updated);
  };

  const handleStatusFilter = (status: string, checked: boolean) => {
    let newStatuses: string[];
    if (checked) {
      newStatuses = [...selectedStatuses, status];
    } else {
      newStatuses = selectedStatuses.filter(s => s !== status);
    }
    setSelectedStatuses(newStatuses);
    updateFilters({ status: newStatuses.length > 0 ? newStatuses : undefined });
  };

  const columns: Column<AppointmentResponse>[] = [
    { key: 'appointment_number', header: 'Appointment #' },
    { key: 'patient_name', header: 'Patient' },
    { key: 'clinician_name', header: 'Clinician' },
    {
      key: 'appointment_date',
      header: 'Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    { key: 'appointment_time', header: 'Time' },
    { key: 'reason', header: 'Reason' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          value={String(value)}
          onChange={(e) => handleStatusUpdate(row, e.target.value)}
          className={`status-pill status-${String(value)}`}
        >
          {APPOINTMENT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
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
        <div className="action-buttons">
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/appointments/${row.id}`)}>
            Details
          </button>
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row)}>
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointments</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Appointment
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Patient</label>
          <select
            className="select"
            value={filters.patient_id || ''}
            onChange={(e) => updateFilters({ patient_id: e.target.value || undefined })}
          >
            <option value="">All Patients</option>
            {patients.map(patient => (
              <option key={patient.id} value={patient.id}>
                {patient.first_name} {patient.last_name}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Clinician</label>
          <select
            className="select"
            value={filters.clinician_id || ''}
            onChange={(e) => updateFilters({ clinician_id: e.target.value || undefined })}
          >
            <option value="">All Clinicians</option>
            {clinicians.map(clinician => (
              <option key={clinician.id} value={clinician.id}>
                {clinician.first_name} {clinician.last_name}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <div className="multi-select">
            {APPOINTMENT_STATUS_OPTIONS.map(status => (
              <label key={status} className="multi-select-option">
                <input
                  type="checkbox"
                  checked={selectedStatuses.includes(status)}
                  onChange={(e) => handleStatusFilter(status, e.target.checked)}
                />
                {status}
              </label>
            ))}
          </div>
        </div>
        <div className="filter-group">
          <label className="filter-label">From Date</label>
          <input
            type="date"
            className="input"
            value={filters.date_from || ''}
            onChange={(e) => updateFilters({ date_from: e.target.value || undefined })}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">To Date</label>
          <input
            type="date"
            className="input"
            value={filters.date_to || ''}
            onChange={(e) => updateFilters({ date_to: e.target.value || undefined })}
          />
        </div>
        <button className="btn btn-secondary" onClick={() => loadData()}>
          Refresh
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <DataTable data={appointments} columns={columns} loading={loading} />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Add Appointment</h2>
              <button onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Patient <span className="required">*</span></label>
                  <select
                    className="form-select"
                    required
                    value={createForm.patient_id}
                    onChange={(e) => setCreateForm({ ...createForm, patient_id: e.target.value })}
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
                  <label className="form-label">Clinician <span className="required">*</span></label>
                  <select
                    className="form-select"
                    required
                    value={createForm.clinician_id}
                    onChange={(e) => setCreateForm({ ...createForm, clinician_id: e.target.value })}
                  >
                    <option value="">Select Clinician</option>
                    {clinicians.map(clinician => (
                      <option key={clinician.id} value={clinician.id}>
                        {clinician.first_name} {clinician.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Date <span className="required">*</span></label>
                  <input
                    type="date"
                    className="form-input"
                    required
                    value={createForm.appointment_date}
                    onChange={(e) => setCreateForm({ ...createForm, appointment_date: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Time <span className="required">*</span></label>
                  <input
                    type="time"
                    className="form-input"
                    required
                    value={createForm.appointment_time}
                    onChange={(e) => setCreateForm({ ...createForm, appointment_time: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Duration (minutes)</label>
                  <input
                    type="number"
                    className="form-input"
                    min="15"
                    max="180"
                    placeholder="30"
                    value={createForm.duration_minutes || ''}
                    onChange={(e) => setCreateForm({ ...createForm, duration_minutes: Number(e.target.value) || undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Reason <span className="required">*</span></label>
                  <textarea
                    className="form-textarea"
                    required
                    value={createForm.reason}
                    onChange={(e) => setCreateForm({ ...createForm, reason: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.notes || ''}
                    onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Appointment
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