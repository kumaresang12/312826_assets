import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_appointments, list_patients, create_appointment, update_appointment, delete_appointment } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { Appointment, AppointmentCreate, AppointmentUpdate, AppointmentListParams, AppointmentStatus, AppointmentType, Patient } from '../types';
import { APPOINTMENT_STATUS_OPTIONS, APPOINTMENT_TYPE_OPTIONS } from '../types';

function formatDateTime(d: string): string { const dt = new Date(d); return dt.toLocaleDateString('en-US') + ' ' + dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); }
function capitalize(s: string): string { return s.charAt(0).toUpperCase() + s.slice(1).replace('_', ' '); }
function getStatusClass(s: AppointmentStatus): string {
  if (s === 'scheduled') return 'pill-blue';
  if (s === 'checked_in') return 'pill-cyan';
  if (s === 'in_progress') return 'pill-yellow';
  if (s === 'completed') return 'pill-green';
  if (s === 'cancelled') return 'pill-gray';
  if (s === 'no_show') return 'pill-red';
  return 'pill-gray';
}

export default function AppointmentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<AppointmentListParams>({
    page: 1,
    page_size: 20,
    status: searchParams.get('status') as AppointmentStatus || undefined,
    date_from: searchParams.get('date_from') || undefined,
    date_to: searchParams.get('date_to') || undefined,
  });
  const [showModal, setShowModal] = useState(false);
  const [editAppt, setEditAppt] = useState<Appointment | null>(null);
  const [form, setForm] = useState<AppointmentCreate>({ patient_id: '', appointment_type: 'consultation', scheduled_time: '', duration_minutes: 30, reason: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);

  const loadData = async (params: AppointmentListParams) => {
    setLoading(true);
    try {
      const [res, pRes] = await Promise.all([list_appointments(params), list_patients({ page_size: 100 })]);
      setAppointments(res.items);
      setPage(res.page);
      setTotalPages(res.total_pages);
      setPatients(pRes.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(filters); }, [filters]);

  const openCreate = () => {
    setEditAppt(null);
    setForm({ patient_id: '', appointment_type: 'consultation', scheduled_time: '', duration_minutes: 30, reason: '' });
    setShowModal(true);
  };

  const openEdit = (a: Appointment) => {
    setEditAppt(a);
    setForm({
      patient_id: a.patient_id,
      appointment_type: a.appointment_type,
      scheduled_time: a.scheduled_time.slice(0, 16),
      duration_minutes: a.duration_minutes,
      reason: a.reason,
      department: a.department,
      provider_name: a.provider_name,
      notes: a.notes,
    });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editAppt) {
        const { patient_id, ...updateData } = form;
        await update_appointment(editAppt.id, updateData as AppointmentUpdate);
        setToast('Appointment updated');
      } else {
        await create_appointment(form);
        setToast('Appointment scheduled');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this appointment?')) return;
    try {
      await delete_appointment(id);
      setToast('Appointment deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (a: Appointment, status: AppointmentStatus) => {
    try {
      await update_appointment(a.id, { status });
      setToast('Status updated');
      setStatusDropdown(null);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<Appointment>[] = [
    { key: 'scheduled_time', header: 'Date/Time', render: (v) => formatDateTime(v as string) },
    { key: 'patient_name', header: 'Patient' },
    { key: 'appointment_type', header: 'Type', render: (v) => capitalize(v as string) },
    { key: 'department', header: 'Department', render: (v) => v || '-' },
    { key: 'provider_name', header: 'Provider', render: (v) => v || '-' },
    {
      key: 'status', header: 'Status', render: (v, r) => (
        <div className="inline-dropdown">
          <span className={`pill ${getStatusClass(v as AppointmentStatus)}`} onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === r.id ? null : r.id); }} style={{ cursor: 'pointer' }}>
            {capitalize(v as string)}
          </span>
          {statusDropdown === r.id && (
            <div className="dropdown-menu">
              {APPOINTMENT_STATUS_OPTIONS.map(s => (
                <div key={s} className="dropdown-item" onClick={(e) => { e.stopPropagation(); handleStatusChange(r, s); }}>{capitalize(s)}</div>
              ))}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'id', header: 'Actions', render: (_, r) => (
        <div className="actions" onClick={e => e.stopPropagation()}>
          <button className="action-btn" onClick={() => openEdit(r)} title="Edit">
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
          </button>
          <button className="action-btn danger" onClick={() => handleDelete(r.id)} title="Delete">
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
          </button>
        </div>
      )
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointments</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Schedule Appointment</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as AppointmentStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {APPOINTMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{capitalize(s)}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="select" value={filters.appointment_type || ''} onChange={e => setFilters(f => ({ ...f, appointment_type: e.target.value as AppointmentType || undefined, page: 1 }))}>
            <option value="">All</option>
            {APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{capitalize(t)}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From</label>
          <input type="date" className="input" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To</label>
          <input type="date" className="input" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
        </div>
      </div>
      <DataTable data={appointments} columns={columns} loading={loading} onRowClick={r => navigate(`/appointments/${r.id}`)} emptyMessage="No appointments found." />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
          <span className="pagination-info">Page {page} of {totalPages}</span>
          <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editAppt ? 'Edit Appointment' : 'Schedule Appointment'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {!editAppt && (
                <div className="form-group">
                  <label className="form-label">Patient <span className="required">*</span></label>
                  <select className="form-select" value={form.patient_id} onChange={e => setForm(f => ({ ...f, patient_id: e.target.value }))}>
                    <option value="">Select patient...</option>
                    {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name} ({p.mrn})</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Type <span className="required">*</span></label>
                <select className="form-select" value={form.appointment_type} onChange={e => setForm(f => ({ ...f, appointment_type: e.target.value as any }))}>
                  {APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{capitalize(t)}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Date/Time <span className="required">*</span></label>
                  <input type="datetime-local" className="form-input" value={form.scheduled_time} onChange={e => setForm(f => ({ ...f, scheduled_time: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Duration (min) <span className="required">*</span></label>
                  <input type="number" className="form-input" value={form.duration_minutes} onChange={e => setForm(f => ({ ...f, duration_minutes: Number(e.target.value) }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Reason <span className="required">*</span></label>
                <textarea className="form-textarea" value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <input className="form-input" value={form.department || ''} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Provider</label>
                  <input className="form-input" value={form.provider_name || ''} onChange={e => setForm(f => ({ ...f, provider_name: e.target.value }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}