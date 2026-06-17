import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_appointments, create_appointment, update_appointment, delete_appointment, update_appointment_status, list_patients, list_providers } from '../api-client';
import type { AppointmentResponse, AppointmentCreate, AppointmentUpdate, AppointmentListParams, PatientResponse, ProviderResponse } from '../types';
import { APPOINTMENT_STATUS_OPTIONS, APPOINTMENT_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusPill = (s: string) => {
  const cls = s === 'scheduled' ? 'pill-blue' : s === 'confirmed' ? 'pill-indigo' : s === 'checked_in' ? 'pill-teal' : s === 'in_progress' ? 'pill-orange' : s === 'completed' ? 'pill-green' : s === 'cancelled' ? 'pill-red' : 'pill-gray';
  return <span className={`pill ${cls}`}>{s.replace('_', ' ')}</span>;
};
const typePill = (t: string) => {
  const cls = t === 'in_person' ? 'pill-blue' : 'pill-purple';
  return <span className={`pill ${cls}`}>{t.replace('_', ' ')}</span>;
};
export default function AppointmentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [providers, setProviders] = useState<ProviderResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<AppointmentListParams>({
    patient_id: undefined, provider_id: undefined, status: undefined, appointment_type: undefined,
    date_from: searchParams.get('date_from') || undefined, date_to: searchParams.get('date_to') || undefined, page: 1, page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editAppt, setEditAppt] = useState<AppointmentResponse | null>(null);
  const [form, setForm] = useState<AppointmentCreate>({ patient_id: '', provider_id: '', scheduled_at: '', duration_minutes: 30, appointment_type: 'in_person' });
  const [submitting, setSubmitting] = useState(false);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const loadData = async (p: AppointmentListParams) => {
    setLoading(true);
    try {
      const res = await list_appointments(p);
      setAppointments(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [pRes, prRes] = await Promise.all([list_patients({ page_size: 100 }), list_providers({ page_size: 100 })]);
        setPatients(pRes.items);
        setProviders(prRes.items);
      } catch (e) { console.error(e); }
    };
    loadOptions();
  }, []);
  const openCreate = () => {
    setEditAppt(null);
    setForm({ patient_id: '', provider_id: '', scheduled_at: '', duration_minutes: 30, appointment_type: 'in_person' });
    setShowModal(true);
  };
  const openEdit = (a: AppointmentResponse) => {
    setEditAppt(a);
    setForm({ patient_id: a.patient_id, provider_id: a.provider_id, scheduled_at: a.scheduled_at.slice(0, 16), duration_minutes: a.duration_minutes, appointment_type: a.appointment_type, reason: a.reason, notes: a.notes });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editAppt) {
        const updated = await update_appointment(editAppt.id, form as AppointmentUpdate);
        setAppointments(as => as.map(a => a.id === updated.id ? updated : a));
        setToast('Appointment updated');
      } else {
        const created = await create_appointment(form);
        setAppointments(as => [created, ...as]);
        setToast('Appointment created');
      }
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Cancel this appointment?')) return;
    try {
      await delete_appointment(id);
      setAppointments(as => as.filter(a => a.id !== id));
      setToast('Appointment cancelled');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (id: string, status: AppointmentListParams['status']) => {
    if (!status) return;
    try {
      const updated = await update_appointment_status(id, { status });
      setAppointments(as => as.map(a => a.id === updated.id ? updated : a));
      setToast('Status updated');
    } catch (e) { setToast((e as Error).message); }
    setStatusDropdown(null);
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const columns: Column<AppointmentResponse>[] = [
    { key: 'scheduled_at', header: 'Scheduled', render: v => new Date(v as string).toLocaleString() },
    { key: 'patient_name', header: 'Patient' },
    { key: 'provider_name', header: 'Provider' },
    { key: 'appointment_type', header: 'Type', render: v => typePill(v as string) },
    { key: 'duration_minutes', header: 'Duration', render: v => `${v} min` },
    { key: 'status', header: 'Status', render: (v, row) => (
      <div className="status-dropdown">
        <span className={`pill ${v === 'scheduled' ? 'pill-blue' : v === 'confirmed' ? 'pill-indigo' : v === 'checked_in' ? 'pill-teal' : v === 'in_progress' ? 'pill-orange' : v === 'completed' ? 'pill-green' : v === 'cancelled' ? 'pill-red' : 'pill-gray'}`} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)} style={{ cursor: 'pointer' }}>{(v as string).replace('_', ' ')}</span>
        {statusDropdown === row.id && (
          <div className="status-dropdown-menu">
            {APPOINTMENT_STATUS_OPTIONS.map(s => <div key={s} className="status-dropdown-item" onClick={() => handleStatusChange(row.id, s)}>{s.replace('_', ' ')}</div>)}
          </div>
        )}
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointments</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Schedule Appointment</button>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.patient_id || ''} onChange={e => setFilters(f => ({ ...f, patient_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Patients</option>
          {patients.map(p => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name}</option>)}
        </select>
        <select className="filter-select" value={filters.provider_id || ''} onChange={e => setFilters(f => ({ ...f, provider_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Providers</option>
          {providers.map(p => <option key={p.id} value={p.id}>Dr. {p.last_name}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as AppointmentListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Status</option>
          {APPOINTMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.appointment_type || ''} onChange={e => setFilters(f => ({ ...f, appointment_type: e.target.value as AppointmentListParams['appointment_type'] || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
        </select>
        <input type="date" className="filter-input" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
        <input type="date" className="filter-input" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="error">{error}</div> : appointments.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-text">No appointments found.</div>
            <button className="btn btn-primary" onClick={openCreate}>Schedule Appointment</button>
          </div>
        ) : (
          <>
            <DataTable data={appointments} columns={columns} onRowClick={a => navigate(`/appointments/${a.id}`)} actions={a => (
              <>
                <button className="btn-icon" onClick={() => openEdit(a)}>✏️</button>
                <button className="btn-icon" onClick={() => handleDelete(a.id)}>🗑️</button>
              </>
            )} />
            <div className="pagination">
              <div className="pagination-info">Showing {appointments.length} of {total}</div>
              <div className="pagination-controls">
                <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
                <span>Page {page} of {totalPages}</span>
                <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">{editAppt ? 'Edit Appointment' : 'Schedule Appointment'}</div>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Patient</label><select className="form-select" value={form.patient_id} onChange={e => setForm(f => ({ ...f, patient_id: e.target.value }))}><option value="">Select patient...</option>{patients.map(p => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Provider</label><select className="form-select" value={form.provider_id} onChange={e => setForm(f => ({ ...f, provider_id: e.target.value }))}><option value="">Select provider...</option>{providers.map(p => <option key={p.id} value={p.id}>Dr. {p.last_name}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Date & Time</label><input type="datetime-local" className="form-input" value={form.scheduled_at} onChange={e => setForm(f => ({ ...f, scheduled_at: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label required">Duration (min)</label><input type="number" className="form-input" value={form.duration_minutes} onChange={e => setForm(f => ({ ...f, duration_minutes: Number(e.target.value) }))} min={15} max={480} /></div>
              </div>
              <div className="form-group"><label className="form-label required">Type</label><select className="form-select" value={form.appointment_type} onChange={e => setForm(f => ({ ...f, appointment_type: e.target.value as AppointmentCreate['appointment_type'] }))}>{APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Reason</label><textarea className="form-textarea" value={form.reason || ''} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleSubmit}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}