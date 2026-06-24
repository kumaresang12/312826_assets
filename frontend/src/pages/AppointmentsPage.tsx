import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_appointments, create_appointment, update_appointment, delete_appointment, list_patients, list_doctors } from '../api-client';
import type { AppointmentResponse, AppointmentCreate, AppointmentUpdate, AppointmentListParams, PatientResponse, DoctorResponse } from '../types';
import { APPOINTMENT_TYPE_OPTIONS, APPOINTMENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function AppointmentsPage() {
  const [searchParams] = useSearchParams();
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [doctors, setDoctors] = useState<DoctorResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<AppointmentListParams>({
    patient_id: undefined,
    doctor_id: undefined,
    status: (searchParams.get('status') as AppointmentListParams['status']) || undefined,
    date_from: searchParams.get('date_from') || undefined,
    date_to: searchParams.get('date_to') || undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editAppt, setEditAppt] = useState<AppointmentResponse | null>(null);
  const [form, setForm] = useState<AppointmentCreate>({
    patient_id: '', doctor_id: '', scheduled_at: '', appointment_type: 'consultation', duration_minutes: 30
  });
  const [saving, setSaving] = useState(false);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const loadData = async (params: AppointmentListParams) => {
    setLoading(true);
    try {
      const res = await list_appointments(params);
      setAppointments(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    const loadRefs = async () => {
      try {
        const [p, d] = await Promise.all([
          list_patients({ page_size: 100 }),
          list_doctors({ page_size: 100 })
        ]);
        setPatients(p.items);
        setDoctors(d.items);
      } catch (e) {
        setError((e as Error).message);
      }
    };
    loadRefs();
  }, []);
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  const handleFilterChange = (key: keyof AppointmentListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
  };
  const openCreate = () => {
    setEditAppt(null);
    setForm({ patient_id: '', doctor_id: '', scheduled_at: '', appointment_type: 'consultation', duration_minutes: 30 });
    setShowModal(true);
  };
  const openEdit = (a: AppointmentResponse) => {
    setEditAppt(a);
    setForm({
      patient_id: a.patient_id, doctor_id: a.doctor_id, scheduled_at: a.scheduled_at.slice(0, 16),
      appointment_type: a.appointment_type, duration_minutes: a.duration_minutes, reason: a.reason, notes: a.notes
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editAppt) {
        const upd: AppointmentUpdate = {
          doctor_id: form.doctor_id, scheduled_at: form.scheduled_at, appointment_type: form.appointment_type,
          duration_minutes: form.duration_minutes, reason: form.reason, notes: form.notes
        };
        const updated = await update_appointment(editAppt.id, upd);
        setAppointments(as => as.map(a => a.id === updated.id ? updated : a));
        setToast('Appointment updated');
      } else {
        await create_appointment(form);
        loadData(filters);
        setToast('Appointment created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this record?')) return;
    try {
      await delete_appointment(id);
      setAppointments(as => as.filter(a => a.id !== id));
      setToast('Appointment deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (id: string, status: AppointmentUpdate['status']) => {
    try {
      const updated = await update_appointment(id, { status });
      setAppointments(as => as.map(a => a.id === updated.id ? updated : a));
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
    setStatusDropdown(null);
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const formatDateTime = (d: string) => new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const getStatusPill = (s: string) => {
    const cls = s === 'scheduled' ? 'pill-blue' : s === 'checked_in' ? 'pill-cyan' : s === 'in_progress' ? 'pill-yellow' : s === 'completed' ? 'pill-green' : s === 'cancelled' ? 'pill-red' : 'pill-gray';
    return <span className={`pill ${cls}`}>{s.replace('_', ' ')}</span>;
  };
  const getTypePill = (t: string) => {
    const cls = t === 'consultation' ? 'pill-blue' : t === 'follow_up' ? 'pill-cyan' : t === 'emergency' ? 'pill-red' : t === 'routine_checkup' ? 'pill-green' : 'pill-purple';
    return <span className={`pill ${cls}`}>{t.replace('_', ' ')}</span>;
  };
  const columns: Column<AppointmentResponse>[] = [
    { key: 'appointment_number', header: 'Appt #' },
    { key: 'patient_name', header: 'Patient' },
    { key: 'doctor_name', header: 'Doctor' },
    { key: 'scheduled_at', header: 'Scheduled At', render: v => formatDateTime(String(v)) },
    { key: 'appointment_type', header: 'Type', render: v => getTypePill(String(v)) },
    { key: 'duration_minutes', header: 'Duration', render: v => `${v} min` },
    { key: 'status', header: 'Status', render: (v, r) => (
      <div className="status-dropdown">
        <span style={{ cursor: 'pointer' }} onClick={() => setStatusDropdown(statusDropdown === r.id ? null : r.id)}>
          {getStatusPill(String(v))} ▾
        </span>
        {statusDropdown === r.id && (
          <div className="status-dropdown-menu">
            {APPOINTMENT_STATUS_OPTIONS.map(s => (
              <div key={s} className="status-option" onClick={() => handleStatusChange(r.id, s)}>{s.replace('_', ' ')}</div>
            ))}
          </div>
        )}
      </div>
    )},
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="actions">
        <button className="action-btn edit" title="Edit" onClick={() => openEdit(r)}>✏️</button>
        <button className="action-btn delete" title="Delete" onClick={() => handleDelete(r.id)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointments</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Appointment</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Patient</label>
          <select className="filter-select" value={filters.patient_id || ''} onChange={e => handleFilterChange('patient_id', e.target.value)}>
            <option value="">All</option>
            {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Doctor</label>
          <select className="filter-select" value={filters.doctor_id || ''} onChange={e => handleFilterChange('doctor_id', e.target.value)}>
            <option value="">All</option>
            {doctors.map(d => <option key={d.id} value={d.id}>{d.first_name} {d.last_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {APPOINTMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From Date</label>
          <input className="filter-input" type="date" value={filters.date_from || ''} onChange={e => handleFilterChange('date_from', e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To Date</label>
          <input className="filter-input" type="date" value={filters.date_to || ''} onChange={e => handleFilterChange('date_to', e.target.value)} />
        </div>
      </div>
      <div className="table-container">
        {loading ? <div className="loading"><div className="spinner" /></div> :
         error ? <div className="empty-state" style={{ color: 'var(--danger)' }}>Error: {error}</div> :
         <DataTable data={appointments} columns={columns} keyField="id" />}
        {!loading && !error && totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Showing {appointments.length} of {total}</span>
            <div className="pagination-buttons">
              <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
              <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editAppt ? 'Edit Appointment' : 'Add Appointment'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Patient <span className="required">*</span></label>
                    <select className="form-select" required value={form.patient_id} onChange={e => setForm({ ...form, patient_id: e.target.value })} disabled={!!editAppt}>
                      <option value="">Select Patient</option>
                      {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Doctor <span className="required">*</span></label>
                    <select className="form-select" required value={form.doctor_id} onChange={e => setForm({ ...form, doctor_id: e.target.value })}>
                      <option value="">Select Doctor</option>
                      {doctors.map(d => <option key={d.id} value={d.id}>{d.first_name} {d.last_name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Scheduled At <span className="required">*</span></label>
                    <input className="form-input" type="datetime-local" required value={form.scheduled_at} onChange={e => setForm({ ...form, scheduled_at: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Type <span className="required">*</span></label>
                    <select className="form-select" required value={form.appointment_type} onChange={e => setForm({ ...form, appointment_type: e.target.value as typeof form.appointment_type })}>
                      {APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Duration (min) <span className="required">*</span></label>
                    <input className="form-input" type="number" required min={15} max={480} value={form.duration_minutes} onChange={e => setForm({ ...form, duration_minutes: Number(e.target.value) })} />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Reason</label>
                    <textarea className="form-textarea" value={form.reason || ''} onChange={e => setForm({ ...form, reason: e.target.value })} />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Notes</label>
                    <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}