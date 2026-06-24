import { useState, useEffect } from 'react';
import { list_appointments, create_appointment, update_appointment, delete_appointment, update_appointment_status, list_doctors, list_patients } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { Appointment, AppointmentCreate, AppointmentUpdate, AppointmentListParams, AppointmentStatus, Doctor, Patient } from '../types';
import { APPOINTMENT_STATUS_OPTIONS } from '../types';
export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AppointmentListParams>({});
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingAppt, setEditingAppt] = useState<Appointment | null>(null);
  const [form, setForm] = useState<AppointmentCreate>({ patient_id: '', doctor_id: '', appointment_date: '', appointment_time: '', reason: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const loadData = async (params: AppointmentListParams) => {
    setLoading(true);
    try {
      const res = await list_appointments({ ...params, page, page_size: 20 });
      setAppointments(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  const loadDoctorsPatients = async () => {
    try {
      const [docRes, patRes] = await Promise.all([list_doctors({ status: 'active', page_size: 100 }), list_patients({ page_size: 100 })]);
      setDoctors(docRes.items);
      setPatients(patRes.items);
    } catch (e) { setToast((e as Error).message); }
  };
  useEffect(() => { loadDoctorsPatients(); }, []);
  useEffect(() => { loadData(filters); }, [filters, page]);
  const handleFilterChange = (key: keyof AppointmentListParams, value: string) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };
  const openCreateModal = () => {
    setEditingAppt(null);
    setForm({ patient_id: '', doctor_id: '', appointment_date: '', appointment_time: '', duration_minutes: 30, reason: '' });
    setShowModal(true);
  };
  const openEditModal = (appt: Appointment) => {
    setEditingAppt(appt);
    setForm({
      patient_id: appt.patient_id,
      doctor_id: appt.doctor_id,
      appointment_date: appt.appointment_date,
      appointment_time: appt.appointment_time,
      duration_minutes: appt.duration_minutes,
      reason: appt.reason,
      notes: appt.notes,
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editingAppt) {
        const updateData: AppointmentUpdate = {
          appointment_date: form.appointment_date,
          appointment_time: form.appointment_time,
          duration_minutes: form.duration_minutes,
          reason: form.reason,
          notes: form.notes,
        };
        const updated = await update_appointment(editingAppt.id, updateData);
        setAppointments((d) => d.map((x) => (x.id === updated.id ? updated : x)));
        setToast('Appointment updated successfully');
      } else {
        const created = await create_appointment(form);
        setAppointments((d) => [...d, created]);
        setToast('Appointment scheduled successfully');
      }
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this appointment?')) return;
    try {
      await delete_appointment(id);
      setAppointments((d) => d.filter((x) => x.id !== id));
      setToast('Appointment deleted successfully');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (id: string, status: AppointmentStatus) => {
    try {
      const updated = await update_appointment_status(id, status);
      setAppointments((d) => d.map((x) => (x.id === updated.id ? updated : x)));
      setToast('Status updated successfully');
    } catch (e) { setToast((e as Error).message); }
    setStatusDropdown(null);
  };
  const getStatusClass = (status: AppointmentStatus) => {
    switch (status) {
      case 'scheduled': return 'pill-blue';
      case 'confirmed': return 'pill-green';
      case 'completed': return 'pill-gray';
      case 'cancelled': return 'pill-red';
      case 'no_show': return 'pill-orange';
      default: return 'pill-gray';
    }
  };
  const columns: Column<Appointment>[] = [
    { key: 'appointment_number', header: 'Appt #' },
    { key: 'patient_name', header: 'Patient' },
    { key: 'doctor_name', header: 'Doctor' },
    { key: 'appointment_date', header: 'Date' },
    { key: 'appointment_time', header: 'Time' },
    { key: 'reason', header: 'Reason' },
    { key: 'status', header: 'Status', render: (_, row) => (
      <div className="status-dropdown">
        <span className={`pill ${getStatusClass(row.status)}`} style={{ cursor: 'pointer' }} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}>{row.status}</span>
        {statusDropdown === row.id && (
          <div className="status-dropdown-menu">
            {APPOINTMENT_STATUS_OPTIONS.map((s) => (
              <div key={s} className="status-dropdown-item" onClick={() => handleStatusChange(row.id, s)}>{s}</div>
            ))}
          </div>
        )}
      </div>
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="action-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
        <button className="action-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )},
  ];
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  useEffect(() => {
    const handleClick = () => setStatusDropdown(null);
    if (statusDropdown) document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [statusDropdown]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointments</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Schedule Appointment</button>
      </div>
      <div className="card">
        <div className="filters">
          <select className="filter-select" onChange={(e) => handleFilterChange('doctor_id', e.target.value)}>
            <option value="">All Doctors</option>
            {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <select className="filter-select" onChange={(e) => handleFilterChange('patient_id', e.target.value)}>
            <option value="">All Patients</option>
            {patients.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select className="filter-select" onChange={(e) => handleFilterChange('status', e.target.value as AppointmentStatus | '')}>
            <option value="">All Status</option>
            {APPOINTMENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <input type="date" className="filter-input" onChange={(e) => handleFilterChange('date_from', e.target.value)} />
          <input type="date" className="filter-input" onChange={(e) => handleFilterChange('date_to', e.target.value)} />
        </div>
        {loading ? <div className="loading">Loading...</div> : appointments.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📅</div>
            <div className="empty-state-text">No appointments scheduled</div>
            <button className="btn btn-primary" onClick={openCreateModal}>+ Schedule Appointment</button>
          </div>
        ) : (
          <>
            <DataTable data={appointments} columns={columns} keyField="id" />
            <div className="pagination">
              <button className="pagination-btn" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
              <span>Page {page} of {totalPages} ({total} total)</span>
              <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingAppt ? 'Edit Appointment' : 'Schedule Appointment'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              {!editingAppt && (
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Patient <span className="required">*</span></label>
                    <select className="form-select" value={form.patient_id} onChange={(e) => setForm({ ...form, patient_id: e.target.value })}>
                      <option value="">Select Patient</option>
                      {patients.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Doctor <span className="required">*</span></label>
                    <select className="form-select" value={form.doctor_id} onChange={(e) => setForm({ ...form, doctor_id: e.target.value })}>
                      <option value="">Select Doctor</option>
                      {doctors.map((d) => <option key={d.id} value={d.id}>{d.name} ({d.specialization})</option>)}
                    </select>
                  </div>
                </div>
              )}
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Date <span className="required">*</span></label>
                  <input type="date" className="form-input" value={form.appointment_date} onChange={(e) => setForm({ ...form, appointment_date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Time <span className="required">*</span></label>
                  <input type="time" className="form-input" value={form.appointment_time} onChange={(e) => setForm({ ...form, appointment_time: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Duration (minutes)</label>
                <input type="number" className="form-input" min="15" max="120" value={form.duration_minutes ?? 30} onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Reason <span className="required">*</span></label>
                <textarea className="form-textarea" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}