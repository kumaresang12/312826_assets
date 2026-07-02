import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_appointments, create_appointment, update_appointment, delete_appointment, update_appointment_status, list_patients } from '../api-client';
import type { Appointment, AppointmentCreate, AppointmentUpdate, AppointmentListParams, Patient, AppointmentStatus } from '../types';
import { APPOINTMENT_STATUS_OPTIONS, APPOINTMENT_TYPE_OPTIONS } from '../types';
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const formatTime = (t: string) => { const [h, m] = t.split(':'); const hr = parseInt(h); return `${hr > 12 ? hr - 12 : hr || 12}:${m} ${hr >= 12 ? 'PM' : 'AM'}`; };
const getStatusPill = (s: string) => {
  const map: Record<string, string> = { scheduled: 'pill-blue', checked_in: 'pill-yellow', in_progress: 'pill-orange', completed: 'pill-green', cancelled: 'pill-red', no_show: 'pill-gray' };
  return map[s] || 'pill-gray';
};
export default function AppointmentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AppointmentListParams>({ page: 1, page_size: 20, date_from: searchParams.get('date_from') || '', date_to: searchParams.get('date_to') || '', status: (searchParams.get('status') as AppointmentStatus) || '' });
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editAppt, setEditAppt] = useState<Appointment | null>(null);
  const [form, setForm] = useState<AppointmentCreate>({ patient_id: '', appointment_date: '', appointment_time: '', duration_minutes: 30, appointment_type: 'in_person', reason: '' });
  const [submitting, setSubmitting] = useState(false);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const loadData = async (p: AppointmentListParams) => {
    setLoading(true);
    try {
      const res = await list_appointments(p);
      setAppointments(res.items);
      setTotalPages(res.total_pages);
      setTotal(res.total);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => {
    const load = async () => { const res = await list_patients({ page_size: 100 }); setPatients(res.items); };
    load();
  }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreate = () => {
    setEditAppt(null);
    setForm({ patient_id: '', appointment_date: '', appointment_time: '', duration_minutes: 30, appointment_type: 'in_person', reason: '' });
    setShowModal(true);
  };
  const openEdit = (a: Appointment) => {
    setEditAppt(a);
    setForm({ patient_id: a.patient_id, appointment_date: a.appointment_date, appointment_time: a.appointment_time, duration_minutes: a.duration_minutes, appointment_type: a.appointment_type, reason: a.reason, notes: a.notes });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editAppt) {
        const upd: AppointmentUpdate = { appointment_date: form.appointment_date, appointment_time: form.appointment_time, duration_minutes: form.duration_minutes, appointment_type: form.appointment_type, reason: form.reason, notes: form.notes };
        await update_appointment(editAppt.id, upd);
        setToast('Appointment updated');
      } else {
        await create_appointment(form);
        setToast('Appointment scheduled');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to cancel this appointment?')) return;
    try {
      await delete_appointment(id);
      setToast('Appointment cancelled');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (id: string, status: string) => {
    try {
      await update_appointment_status(id, status);
      setToast('Status updated');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setStatusDropdown(null); }
  };
  const columns: Column<Appointment>[] = [
    { key: 'appointment_number', header: 'Appt #' },
    { key: 'patient_name', header: 'Patient', render: (v, row) => <span className="link" onClick={e => { e.stopPropagation(); navigate(`/patients/${row.patient_id}`); }}>{v as string}</span> },
    { key: 'appointment_date', header: 'Date', render: v => formatDate(v as string) },
    { key: 'appointment_time', header: 'Time', render: v => formatTime(v as string) },
    { key: 'appointment_type', header: 'Type', render: v => <span className={`pill ${v === 'in_person' ? 'pill-blue' : 'pill-purple'}`}>{(v as string).replace('_', ' ')}</span> },
    { key: 'reason', header: 'Reason', render: v => (v as string).length > 25 ? (v as string).slice(0, 25) + '...' : v as string },
    { key: 'status', header: 'Status', render: (v, row) => (
      <div className="status-dropdown" onClick={e => e.stopPropagation()}>
        <span className={`pill ${getStatusPill(v as string)}`} style={{ cursor: 'pointer' }} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}>{(v as string).replace('_', ' ')}</span>
        {statusDropdown === row.id && (
          <div className="status-dropdown-menu">
            {APPOINTMENT_STATUS_OPTIONS.map(s => <div key={s} className="status-dropdown-item" onClick={() => handleStatusChange(row.id, s)}>{s.replace('_', ' ')}</div>)}
          </div>
        )}
      </div>
    ) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => openEdit(row)}><svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg></button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)}><svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
      </div>
    ) },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointments</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Schedule Appointment</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <span className="filter-label">Patient</span>
          <select className="filter-select" value={filters.patient_id || ''} onChange={e => setFilters({ ...filters, patient_id: e.target.value, page: 1 })}>
            <option value="">All Patients</option>
            {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <span className="filter-label">Status</span>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as AppointmentListParams['status'], page: 1 })}>
            <option value="">All</option>
            {APPOINTMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <span className="filter-label">Type</span>
          <select className="filter-select" value={filters.appointment_type || ''} onChange={e => setFilters({ ...filters, appointment_type: e.target.value as AppointmentListParams['appointment_type'], page: 1 })}>
            <option value="">All</option>
            {APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <span className="filter-label">From</span>
          <input type="date" className="filter-input" value={filters.date_from || ''} onChange={e => setFilters({ ...filters, date_from: e.target.value, page: 1 })} />
        </div>
        <div className="filter-group">
          <span className="filter-label">To</span>
          <input type="date" className="filter-input" value={filters.date_to || ''} onChange={e => setFilters({ ...filters, date_to: e.target.value, page: 1 })} />
        </div>
      </div>
      <div className="card">
        <DataTable data={appointments} columns={columns} loading={loading} emptyMessage="No appointments found" />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
            <span className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</span>
            <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editAppt ? 'Edit Appointment' : 'Schedule Appointment'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}><svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Patient <span className="required">*</span></label>
                <select className="form-select" value={form.patient_id} onChange={e => setForm({ ...form, patient_id: e.target.value })} disabled={!!editAppt}>
                  <option value="">Select patient...</option>
                  {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Date <span className="required">*</span></label><input type="date" className="form-input" value={form.appointment_date} onChange={e => setForm({ ...form, appointment_date: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Time <span className="required">*</span></label><input type="time" className="form-input" value={form.appointment_time} onChange={e => setForm({ ...form, appointment_time: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Duration (min) <span className="required">*</span></label><select className="form-select" value={form.duration_minutes} onChange={e => setForm({ ...form, duration_minutes: Number(e.target.value) })}>{[15, 30, 45, 60, 90, 120].map(d => <option key={d} value={d}>{d}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Type <span className="required">*</span></label><select className="form-select" value={form.appointment_type} onChange={e => setForm({ ...form, appointment_type: e.target.value as AppointmentCreate['appointment_type'] })}>{APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
              </div>
              <div className="form-group"><label className="form-label">Reason <span className="required">*</span></label><textarea className="form-textarea" value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : editAppt ? 'Update' : 'Schedule'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.toLowerCase().includes('error') ? 'error' : ''}`}>{toast}</div>}
    </div>
  );
}