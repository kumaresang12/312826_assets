import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_appointments, create_appointment, update_appointment, delete_appointment, update_appointment_status, list_patients, list_doctors } from '../api-client';
import type { AppointmentResponse, AppointmentCreate, AppointmentListParams, PatientResponse, DoctorResponse, AppointmentStatus } from '../types';
import { APPOINTMENT_STATUS_OPTIONS, APPOINTMENT_TYPE_OPTIONS } from '../types';
function formatDateTime(dt: string): string {
  return new Date(dt).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
}
export default function AppointmentsPage() {
  const [searchParams] = useSearchParams();
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [doctors, setDoctors] = useState<DoctorResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<AppointmentListParams>({
    page: 1, page_size: 20,
    date_from: searchParams.get('date_from') || undefined,
    date_to: searchParams.get('date_to') || undefined
  });
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editAppointment, setEditAppointment] = useState<AppointmentResponse | null>(null);
  const [form, setForm] = useState<AppointmentCreate & { status?: AppointmentStatus }>({ patient_id: '', doctor_id: '', appointment_datetime: '', duration_minutes: 30, appointment_type: 'consultation' });
  const [statusUpdating, setStatusUpdating] = useState<string | null>(null);
  const loadData = async (params: AppointmentListParams) => {
    setLoading(true);
    try {
      const res = await list_appointments(params);
      setAppointments(res.items);
      setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  const loadDropdowns = async () => {
    try {
      const [p, d] = await Promise.all([list_patients({ status: 'active', page_size: 100 }), list_doctors({ status: 'active', page_size: 100 })]);
      setPatients(p.items);
      setDoctors(d.items);
    } catch (e) { console.error(e); }
  };
  useEffect(() => { loadData(filters); loadDropdowns(); }, []);
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      await create_appointment(form);
      setShowModal(false);
      setForm({ patient_id: '', doctor_id: '', appointment_datetime: '', duration_minutes: 30, appointment_type: 'consultation' });
      setToast('Appointment booked successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editAppointment) return;
    try {
      const updateData = { ...form, status: form.status };
      await update_appointment(editAppointment.id, updateData);
      setEditAppointment(null);
      setToast('Appointment updated successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this record?')) return;
    try {
      await delete_appointment(id);
      setToast('Appointment deleted successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (id: string, status: AppointmentStatus) => {
    setStatusUpdating(id);
    try {
      await update_appointment_status(id, status);
      setAppointments(apps => apps.map(a => a.id === id ? { ...a, status } : a));
      setToast('Status updated');
    } catch (e) { setToast((e as Error).message); }
    finally { setStatusUpdating(null); }
  };
  const openEdit = (a: AppointmentResponse) => {
    setEditAppointment(a);
    setForm({ patient_id: a.patient_id, doctor_id: a.doctor_id, appointment_datetime: a.appointment_datetime.slice(0, 16), duration_minutes: a.duration_minutes, appointment_type: a.appointment_type, reason: a.reason, notes: a.notes, status: a.status });
  };
  const columns: Column<AppointmentResponse>[] = [
    { key: 'appointment_datetime', header: 'Date/Time', render: (v) => formatDateTime(String(v)) },
    { key: 'patient_name', header: 'Patient' },
    { key: 'doctor_name', header: 'Doctor', render: (v) => `Dr. ${v}` },
    { key: 'appointment_type', header: 'Type', render: (v) => <span className={`pill pill-${getTypeColor(String(v))}`}>{String(v)}</span> },
    { key: 'duration_minutes', header: 'Duration', render: (v) => `${v} min` },
    { key: 'status', header: 'Status', render: (v, row) => (
      <div className="status-dropdown" onClick={e => e.stopPropagation()}>
        <select className={`pill pill-${getStatusColor(String(v))}`} value={String(v)} onChange={e => handleStatusChange(row.id, e.target.value as AppointmentStatus)} disabled={statusUpdating === row.id}>
          {APPOINTMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointments</h1>
        <button className="btn btn-primary" onClick={() => { setShowModal(true); setForm({ patient_id: '', doctor_id: '', appointment_datetime: '', duration_minutes: 30, appointment_type: 'consultation' }); }}>+ Book Appointment</button>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.patient_id || ''} onChange={e => setFilters(f => ({ ...f, patient_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Patients</option>
          {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
        </select>
        <select className="filter-select" value={filters.doctor_id || ''} onChange={e => setFilters(f => ({ ...f, doctor_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Doctors</option>
          {doctors.map(d => <option key={d.id} value={d.id}>Dr. {d.first_name} {d.last_name}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as AppointmentListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Status</option>
          {APPOINTMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <input type="date" className="filter-input" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
        <input type="date" className="filter-input" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
      </div>
      {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem' }}>{error}</div>}
      <DataTable data={appointments} columns={columns} loading={loading} keyField="id" onRowClick={(row) => openEdit(row)} />
      <div className="pagination">
        <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
        {[...Array(Math.min(totalPages, 5))].map((_, i) => (
          <button key={i + 1} className={`pagination-btn ${filters.page === i + 1 ? 'active' : ''}`} onClick={() => setFilters(f => ({ ...f, page: i + 1 }))}>{i + 1}</button>
        ))}
        <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
      </div>
      {(showModal || editAppointment) && (
        <div className="modal-overlay" onClick={() => { setShowModal(false); setEditAppointment(null); }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editAppointment ? 'Edit Appointment' : 'Book Appointment'}</h3>
              <button className="modal-close" onClick={() => { setShowModal(false); setEditAppointment(null); }}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Patient <span className="required">*</span></label>
                <select className="form-select" value={form.patient_id} onChange={e => setForm({ ...form, patient_id: e.target.value })} disabled={!!editAppointment}>
                  <option value="">Select Patient</option>
                  {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Doctor <span className="required">*</span></label>
                <select className="form-select" value={form.doctor_id} onChange={e => setForm({ ...form, doctor_id: e.target.value })}>
                  <option value="">Select Doctor</option>
                  {doctors.map(d => <option key={d.id} value={d.id}>Dr. {d.first_name} {d.last_name} - {d.specialty}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Date & Time <span className="required">*</span></label>
                  <input type="datetime-local" className="form-input" value={form.appointment_datetime} onChange={e => setForm({ ...form, appointment_datetime: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Duration (minutes) <span className="required">*</span></label>
                  <input type="number" className="form-input" value={form.duration_minutes} onChange={e => setForm({ ...form, duration_minutes: Number(e.target.value) })} min={15} max={180} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Type <span className="required">*</span></label>
                <select className="form-select" value={form.appointment_type} onChange={e => setForm({ ...form, appointment_type: e.target.value as typeof form.appointment_type })}>
                  {APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Reason</label>
                <input className="form-input" value={form.reason || ''} onChange={e => setForm({ ...form, reason: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value || null })} />
              </div>
              {editAppointment && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || editAppointment.status} onChange={e => setForm({ ...form, status: e.target.value as AppointmentStatus })}>
                    {APPOINTMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditAppointment(null); }}>Cancel</button>
              <button className="btn btn-primary" onClick={editAppointment ? handleUpdate : handleCreate}>{editAppointment ? 'Save Changes' : 'Book Appointment'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
function getStatusColor(status: string): string {
  const colors: Record<string, string> = { scheduled: 'blue', confirmed: 'cyan', in_progress: 'yellow', completed: 'green', cancelled: 'red', no_show: 'orange' };
  return colors[status] || 'gray';
}
function getTypeColor(type: string): string {
  const colors: Record<string, string> = { consultation: 'blue', follow_up: 'purple', procedure: 'indigo', emergency: 'red', telemedicine: 'teal' };
  return colors[type] || 'gray';
}