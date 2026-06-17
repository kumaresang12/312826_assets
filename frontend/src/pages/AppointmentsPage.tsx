import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_appointments, create_appointment, update_appointment, cancel_appointment, list_patients, list_providers } from '../api-client';
import type { AppointmentResponse, AppointmentCreateRequest, AppointmentUpdateRequest, AppointmentListParams, PatientResponse, ProviderResponse } from '../types';
import { APPOINTMENT_STATUS_OPTIONS, APPOINTMENT_TYPE_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
function formatDateTime(d: string) {
  return new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}
function getStatusPill(status: string) {
  const colors: Record<string, string> = { scheduled: 'pill-blue', confirmed: 'pill-cyan', checked_in: 'pill-yellow', in_progress: 'pill-orange', completed: 'pill-green', cancelled: 'pill-red', no_show: 'pill-gray' };
  return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
}
function getTypePill(type: string) {
  const colors: Record<string, string> = { in_person: 'pill-blue', telehealth: 'pill-purple', follow_up: 'pill-teal', new_patient: 'pill-green' };
  return <span className={`pill ${colors[type] || 'pill-gray'}`}>{type.replace('_', ' ')}</span>;
}
export default function AppointmentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AppointmentListParams>(() => {
    const f: AppointmentListParams = { page: 1, page_size: 20 };
    if (searchParams.get('date_from')) f.date_from = searchParams.get('date_from')!;
    if (searchParams.get('date_to')) f.date_to = searchParams.get('date_to')!;
    return f;
  });
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [providers, setProviders] = useState<ProviderResponse[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editAppt, setEditAppt] = useState<AppointmentResponse | null>(null);
  const [form, setForm] = useState<AppointmentCreateRequest>({ patient_id: '', provider_id: '', scheduled_at: '', duration_minutes: 30, appointment_type: 'in_person' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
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
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };
  const loadDropdowns = async () => {
    try {
      const [pRes, prRes] = await Promise.all([list_patients({ page_size: 100 }), list_providers({ page_size: 100 })]);
      setPatients(pRes.items);
      setProviders(prRes.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => { loadDropdowns(); }, []);
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleCreate = () => {
    setEditAppt(null);
    setForm({ patient_id: '', provider_id: '', scheduled_at: '', duration_minutes: 30, appointment_type: 'in_person' });
    setShowModal(true);
  };
  const handleEdit = (a: AppointmentResponse) => {
    setEditAppt(a);
    setForm({ patient_id: a.patient_id, provider_id: a.provider_id, scheduled_at: a.scheduled_at.slice(0, 16), duration_minutes: a.duration_minutes, appointment_type: a.appointment_type, reason: a.reason, notes: a.notes });
    setShowModal(true);
  };
  const handleCancel = async (a: AppointmentResponse) => {
    if (!window.confirm('Cancel this appointment?')) return;
    try {
      await cancel_appointment(a.id);
      setToast({ msg: 'Appointment cancelled', type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    }
  };
  const handleStatusChange = async (a: AppointmentResponse, newStatus: string) => {
    try {
      await update_appointment(a.id, { status: newStatus as AppointmentUpdateRequest['status'] });
      setToast({ msg: 'Status updated', type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setStatusDropdown(null);
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editAppt) {
        const upd: AppointmentUpdateRequest = { scheduled_at: form.scheduled_at, duration_minutes: form.duration_minutes, appointment_type: form.appointment_type, reason: form.reason, notes: form.notes };
        await update_appointment(editAppt.id, upd);
        setToast({ msg: 'Appointment updated', type: 'success' });
      } else {
        await create_appointment(form);
        setToast({ msg: 'Appointment scheduled', type: 'success' });
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const columns: Column<AppointmentResponse>[] = [
    { key: 'scheduled_at', header: 'Scheduled', render: v => formatDateTime(v as string) },
    { key: 'patient_name', header: 'Patient' },
    { key: 'provider_name', header: 'Provider', render: v => `Dr. ${v}` },
    { key: 'appointment_type', header: 'Type', render: v => getTypePill(v as string) },
    { key: 'duration_minutes', header: 'Duration', render: v => `${v} min` },
    { key: 'status', header: 'Status', render: (v, row) => (
      <div className="status-dropdown">
        <span className={`pill ${getStatusPill(v as string).props.className.split(' ')[1]}`} style={{ cursor: 'pointer' }} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}>
          {(v as string).replace('_', ' ')}
        </span>
        {statusDropdown === row.id && (
          <div className="status-dropdown-menu">
            {APPOINTMENT_STATUS_OPTIONS.map(s => (
              <div key={s} className="status-dropdown-item" onClick={() => handleStatusChange(row, s)}>{s.replace('_', ' ')}</div>
            ))}
          </div>
        )}
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointments</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ Schedule Appointment</button>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.patient_id || ''} onChange={e => setFilters(f => ({ ...f, patient_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Patients</option>
          {patients.map(p => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name}</option>)}
        </select>
        <select className="filter-select" value={filters.provider_id || ''} onChange={e => setFilters(f => ({ ...f, provider_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Providers</option>
          {providers.map(p => <option key={p.id} value={p.id}>Dr. {p.last_name}, {p.first_name}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as AppointmentListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Status</option>
          {APPOINTMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.appointment_type || ''} onChange={e => setFilters(f => ({ ...f, appointment_type: e.target.value as AppointmentListParams['appointment_type'] || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {APPOINTMENT_TYPE_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <input type="date" className="filter-input" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
        <input type="date" className="filter-input" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : appointments.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state-text">No appointments found</p>
            <button className="btn btn-primary" onClick={handleCreate}>Schedule Appointment</button>
          </div>
        ) : (
          <>
            <DataTable data={appointments} columns={columns} onView={a => navigate(`/appointments/${a.id}`)} onEdit={handleEdit} onDelete={handleCancel} />
            <div className="pagination">
              <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
              <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editAppt ? 'Edit Appointment' : 'Schedule Appointment'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Patient <span className="required">*</span></label>
                  <select className="form-select" required value={form.patient_id} onChange={e => setForm(f => ({ ...f, patient_id: e.target.value }))} disabled={!!editAppt}>
                    <option value="">Select patient...</option>
                    {patients.map(p => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name} ({p.mrn})</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Provider <span className="required">*</span></label>
                  <select className="form-select" required value={form.provider_id} onChange={e => setForm(f => ({ ...f, provider_id: e.target.value }))} disabled={!!editAppt}>
                    <option value="">Select provider...</option>
                    {providers.map(p => <option key={p.id} value={p.id}>Dr. {p.last_name}, {p.first_name} - {p.specialty}</option>)}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Date & Time <span className="required">*</span></label>
                    <input className="form-input" type="datetime-local" required value={form.scheduled_at} onChange={e => setForm(f => ({ ...f, scheduled_at: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Duration (min) <span className="required">*</span></label>
                    <input className="form-input" type="number" min={15} max={240} required value={form.duration_minutes} onChange={e => setForm(f => ({ ...f, duration_minutes: Number(e.target.value) }))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Type <span className="required">*</span></label>
                  <select className="form-select" required value={form.appointment_type} onChange={e => setForm(f => ({ ...f, appointment_type: e.target.value as typeof form.appointment_type }))}>
                    {APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Reason</label>
                  <textarea className="form-textarea" value={form.reason || ''} onChange={e => setForm(f => ({ ...f, reason: e.target.value || undefined }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || undefined }))} />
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
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}