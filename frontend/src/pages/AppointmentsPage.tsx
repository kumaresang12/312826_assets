import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_appointments, list_patients, list_providers, create_appointment, update_appointment, delete_appointment } from '../api-client';
import type { AppointmentResponse, AppointmentCreateRequest, AppointmentUpdateRequest, AppointmentListParams, PatientResponse, ProviderResponse } from '../types';
import { APPOINTMENT_TYPE_OPTIONS, APPOINTMENT_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
function formatDateTime(d: string) { return new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }); }
function apptTypePill(t: string) {
  const map: Record<string, string> = { consultation: 'pill-blue', follow_up: 'pill-teal', procedure: 'pill-purple', annual_checkup: 'pill-green', urgent: 'pill-red' };
  return <span className={`pill ${map[t] || 'pill-gray'}`}>{t.replace('_', ' ')}</span>;
}
function apptStatusPill(s: string) {
  const map: Record<string, string> = { scheduled: 'pill-blue', confirmed: 'pill-cyan', checked_in: 'pill-purple', in_progress: 'pill-orange', completed: 'pill-green', cancelled: 'pill-gray', no_show: 'pill-red' };
  return <span className={`pill ${map[s] || 'pill-gray'}`}>{s.replace('_', ' ')}</span>;
}
export default function AppointmentsPage() {
  const [searchParams] = useSearchParams();
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [providers, setProviders] = useState<ProviderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AppointmentListParams>({
    date_from: searchParams.get('date_from') || undefined,
    date_to: searchParams.get('date_to') || undefined
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [createModal, setCreateModal] = useState(false);
  const [editModal, setEditModal] = useState(false);
  const [selectedAppt, setSelectedAppt] = useState<AppointmentResponse | null>(null);
  const [createForm, setCreateForm] = useState<AppointmentCreateRequest>({ patient_id: '', provider_id: '', appointment_datetime: '', duration_minutes: 30, appointment_type: 'consultation' });
  const [editForm, setEditForm] = useState<AppointmentUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const loadData = async (p = page, f = filters) => {
    setLoading(true);
    try {
      const [apptRes, patRes, provRes] = await Promise.all([
        list_appointments({ ...f, page: p, page_size: 20 }),
        list_patients({ page_size: 100 }),
        list_providers({ page_size: 100 })
      ]);
      setAppointments(apptRes.items);
      setTotalPages(apptRes.total_pages);
      setTotal(apptRes.total);
      setPage(apptRes.page);
      setPatients(patRes.items);
      setProviders(provRes.items);
    } catch (e) { showToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, []);
  const handleFilterChange = (key: keyof AppointmentListParams, value: string) => {
    const newFilters = { ...filters, [key]: value || undefined };
    setFilters(newFilters);
    loadData(1, newFilters);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_appointment(createForm);
      setCreateModal(false);
      setCreateForm({ patient_id: '', provider_id: '', appointment_datetime: '', duration_minutes: 30, appointment_type: 'consultation' });
      loadData(1);
      showToast('Appointment scheduled');
    } catch (e) { showToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleEdit = (a: AppointmentResponse) => {
    setSelectedAppt(a);
    setEditForm({ provider_id: a.provider_id, appointment_datetime: a.appointment_datetime.slice(0, 16), duration_minutes: a.duration_minutes, appointment_type: a.appointment_type, status: a.status, reason: a.reason, notes: a.notes });
    setEditModal(true);
  };
  const handleUpdate = async () => {
    if (!selectedAppt) return;
    setSaving(true);
    try {
      await update_appointment(selectedAppt.id, editForm);
      setEditModal(false);
      loadData();
      showToast('Appointment updated');
    } catch (e) { showToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (a: AppointmentResponse) => {
    if (!window.confirm('Cancel this appointment?')) return;
    try {
      await delete_appointment(a.id);
      loadData();
      showToast('Appointment cancelled');
    } catch (e) { showToast((e as Error).message); }
  };
  const handleStatusChange = async (a: AppointmentResponse, newStatus: string) => {
    try {
      await update_appointment(a.id, { status: newStatus as AppointmentUpdateRequest['status'] });
      loadData();
      showToast('Status updated');
    } catch (e) { showToast((e as Error).message); }
  };
  const columns: Column<AppointmentResponse>[] = [
    { key: 'appointment_datetime', header: 'Date/Time', render: v => formatDateTime(String(v)) },
    { key: 'patient_name', header: 'Patient' },
    { key: 'provider_name', header: 'Provider' },
    { key: 'appointment_type', header: 'Type', render: v => apptTypePill(String(v)) },
    { key: 'duration_minutes', header: 'Duration', render: v => `${v} min` },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className="select" style={{ minWidth: '120px', padding: '0.25rem 0.5rem' }} value={String(v)} onChange={e => handleStatusChange(row, e.target.value)}>
        {APPOINTMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
      </select>
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" title="Edit" onClick={e => { e.stopPropagation(); handleEdit(row); }}>✏️</button>
        <button className="icon-btn danger" title="Cancel" onClick={e => { e.stopPropagation(); handleDelete(row); }}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointments</h1>
        <button className="btn btn-primary" onClick={() => setCreateModal(true)}>+ Schedule Appointment</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <span className="filter-label">Patient</span>
          <select className="select" onChange={e => handleFilterChange('patient_id', e.target.value)}>
            <option value="">All</option>
            {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <span className="filter-label">Provider</span>
          <select className="select" onChange={e => handleFilterChange('provider_id', e.target.value)}>
            <option value="">All</option>
            {providers.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <span className="filter-label">Status</span>
          <select className="select" onChange={e => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {APPOINTMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <span className="filter-label">From</span>
          <input type="date" className="input" value={filters.date_from || ''} onChange={e => handleFilterChange('date_from', e.target.value)} />
        </div>
        <div className="filter-group">
          <span className="filter-label">To</span>
          <input type="date" className="input" value={filters.date_to || ''} onChange={e => handleFilterChange('date_to', e.target.value)} />
        </div>
      </div>
      <div className="card">
        <DataTable data={appointments} columns={columns} loading={loading} />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Showing {appointments.length} of {total}</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => loadData(page - 1)}>Prev</button>
              <span style={{ padding: '0 0.5rem' }}>{page} / {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => loadData(page + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {createModal && (
        <div className="modal-overlay" onClick={() => setCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Schedule Appointment</h2><button className="icon-btn" onClick={() => setCreateModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group"><label className="form-label">Patient <span className="required">*</span></label><select className="select" value={createForm.patient_id} onChange={e => setCreateForm({ ...createForm, patient_id: e.target.value })}><option value="">Select patient</option>{patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Provider <span className="required">*</span></label><select className="select" value={createForm.provider_id} onChange={e => setCreateForm({ ...createForm, provider_id: e.target.value })}><option value="">Select provider</option>{providers.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Date/Time <span className="required">*</span></label><input type="datetime-local" className="input" value={createForm.appointment_datetime} onChange={e => setCreateForm({ ...createForm, appointment_datetime: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Duration (min) <span className="required">*</span></label><input type="number" className="input" value={createForm.duration_minutes} onChange={e => setCreateForm({ ...createForm, duration_minutes: Number(e.target.value) })} /></div>
                <div className="form-group"><label className="form-label">Type <span className="required">*</span></label><select className="select" value={createForm.appointment_type} onChange={e => setCreateForm({ ...createForm, appointment_type: e.target.value as typeof createForm.appointment_type })}>{APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group full"><label className="form-label">Reason</label><textarea className="textarea" value={createForm.reason || ''} onChange={e => setCreateForm({ ...createForm, reason: e.target.value })} /></div>
                <div className="form-group full"><label className="form-label">Notes</label><textarea className="textarea" value={createForm.notes || ''} onChange={e => setCreateForm({ ...createForm, notes: e.target.value })} /></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setCreateModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate} disabled={saving}>{saving ? 'Saving...' : 'Schedule'}</button></div>
          </div>
        </div>
      )}
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Appointment</h2><button className="icon-btn" onClick={() => setEditModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group"><label className="form-label">Provider</label><select className="select" value={editForm.provider_id || ''} onChange={e => setEditForm({ ...editForm, provider_id: e.target.value })}><option value="">Select provider</option>{providers.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Date/Time</label><input type="datetime-local" className="input" value={editForm.appointment_datetime || ''} onChange={e => setEditForm({ ...editForm, appointment_datetime: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Duration (min)</label><input type="number" className="input" value={editForm.duration_minutes || ''} onChange={e => setEditForm({ ...editForm, duration_minutes: Number(e.target.value) })} /></div>
                <div className="form-group"><label className="form-label">Type</label><select className="select" value={editForm.appointment_type || ''} onChange={e => setEditForm({ ...editForm, appointment_type: e.target.value as typeof editForm.appointment_type })}>{APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Status</label><select className="select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as typeof editForm.status })}>{APPOINTMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group full"><label className="form-label">Reason</label><textarea className="textarea" value={editForm.reason || ''} onChange={e => setEditForm({ ...editForm, reason: e.target.value })} /></div>
                <div className="form-group full"><label className="form-label">Notes</label><textarea className="textarea" value={editForm.notes || ''} onChange={e => setEditForm({ ...editForm, notes: e.target.value })} /></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}