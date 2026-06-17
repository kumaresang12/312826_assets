import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_appointments, create_appointment, update_appointment, delete_appointment, update_appointment_status, list_patients, list_providers } from '../api-client';
import type { AppointmentResponse, AppointmentCreate, AppointmentUpdate, AppointmentListParams, PatientResponse, ProviderResponse, AppointmentStatus } from '../types';
import { APPOINTMENT_STATUS_OPTIONS, APPOINTMENT_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function AppointmentsPage() {
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [providers, setProviders] = useState<ProviderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<AppointmentListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editAppointment, setEditAppointment] = useState<AppointmentResponse | null>(null);
  const [form, setForm] = useState<AppointmentCreate>({ patient_id: '', provider_id: '', appointment_datetime: '', duration_minutes: 30, appointment_type: 'routine' });
  const [toast, setToast] = useState<string | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const loadData = async (params: AppointmentListParams) => {
    setLoading(true);
    try {
      const [apRes, pRes, prRes] = await Promise.all([list_appointments(params), list_patients({ page_size: 100 }), list_providers({ page_size: 100 })]);
      setAppointments(apRes.items);
      setTotal(apRes.total);
      setPage(apRes.page);
      setTotalPages(apRes.total_pages);
      setPatients(pRes.items);
      setProviders(prRes.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      await create_appointment(form);
      setToast('Appointment scheduled');
      setShowModal(false);
      resetForm();
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editAppointment) return;
    try {
      const updateData: AppointmentUpdate = { provider_id: form.provider_id, appointment_datetime: form.appointment_datetime, duration_minutes: form.duration_minutes, appointment_type: form.appointment_type, reason_for_visit: form.reason_for_visit, notes: form.notes };
      await update_appointment(editAppointment.id, updateData);
      setToast('Appointment updated');
      setEditAppointment(null);
      setShowModal(false);
      resetForm();
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Cancel this appointment?')) return;
    try {
      await delete_appointment(id);
      setToast('Appointment cancelled');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (id: string, status: AppointmentStatus) => {
    try {
      await update_appointment_status(id, { status });
      setToast('Status updated');
      setStatusDropdown(null);
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const resetForm = () => setForm({ patient_id: '', provider_id: '', appointment_datetime: '', duration_minutes: 30, appointment_type: 'routine' });
  const openEdit = (a: AppointmentResponse) => {
    setEditAppointment(a);
    setForm({ patient_id: a.patient_id, provider_id: a.provider_id, appointment_datetime: a.appointment_datetime.slice(0, 16), duration_minutes: a.duration_minutes, appointment_type: a.appointment_type, reason_for_visit: a.reason_for_visit, notes: a.notes });
    setShowModal(true);
  };
  const formatDateTime = (dt: string) => new Date(dt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' });
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { scheduled: 'pill-blue', confirmed: 'pill-cyan', checked_in: 'pill-indigo', in_progress: 'pill-yellow', completed: 'pill-green', cancelled: 'pill-red', no_show: 'pill-orange' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  const getTypePill = (type: string) => {
    const colors: Record<string, string> = { new_patient: 'pill-purple', follow_up: 'pill-blue', urgent: 'pill-red', routine: 'pill-gray', telehealth: 'pill-teal' };
    return <span className={`pill ${colors[type] || 'pill-gray'}`}>{type.replace('_', ' ')}</span>;
  };
  const columns: Column<AppointmentResponse>[] = [
    { key: 'appointment_datetime', header: 'Date/Time', render: v => formatDateTime(String(v)) },
    { key: 'patient_name', header: 'Patient' },
    { key: 'provider_name', header: 'Provider', render: v => `Dr. ${v}` },
    { key: 'appointment_type', header: 'Type', render: v => getTypePill(String(v)) },
    { key: 'duration_minutes', header: 'Duration', render: v => `${v} min` },
    { key: 'status', header: 'Status', render: (v, r) => (
      <div style={{ position: 'relative' }}>
        <span style={{ cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === r.id ? null : r.id); }}>{getStatusPill(String(v))}</span>
        {statusDropdown === r.id && (
          <div style={{ position: 'absolute', top: '100%', left: 0, background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius)', boxShadow: 'var(--shadow)', zIndex: 10 }}>
            {APPOINTMENT_STATUS_OPTIONS.map(s => <div key={s} style={{ padding: '0.5rem', cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); handleStatusChange(r.id, s); }}>{s.replace('_', ' ')}</div>)}
          </div>
        )}
      </div>
    )},
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="actions">
        <button className="btn btn-sm btn-primary" onClick={(e) => { e.stopPropagation(); navigate(`/appointments/${r.id}`); }}>View</button>
        <button className="icon-btn" onClick={(e) => { e.stopPropagation(); openEdit(r); }}>✏️</button>
        <button className="icon-btn delete" onClick={(e) => { e.stopPropagation(); handleDelete(r.id); }}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div onClick={() => setStatusDropdown(null)}>
      <div className="page-header">
        <h1 className="page-title">Appointments ({total})</h1>
        <button className="btn btn-primary" onClick={() => { resetForm(); setEditAppointment(null); setShowModal(true); }}>+ Schedule Appointment</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Patient</label>
          <select onChange={e => setFilters(f => ({ ...f, patient_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Patients</option>
            {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Provider</label>
          <select onChange={e => setFilters(f => ({ ...f, provider_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Providers</option>
            {providers.map(p => <option key={p.id} value={p.id}>Dr. {p.first_name} {p.last_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select onChange={e => setFilters(f => ({ ...f, status: e.target.value as AppointmentListParams['status'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {APPOINTMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Type</label>
          <select onChange={e => setFilters(f => ({ ...f, appointment_type: e.target.value as AppointmentListParams['appointment_type'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>From</label>
          <input type="date" onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label>To</label>
          <input type="date" onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
        </div>
      </div>
      {loading ? <div className="loading">Loading...</div> : <DataTable data={appointments} columns={columns} />}
      {totalPages > 1 && (
        <div className="pagination">
          <button disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
          <span>Page {page} of {totalPages}</span>
          <button disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editAppointment ? 'Edit Appointment' : 'Schedule Appointment'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="required">Patient</label>
                  <select value={form.patient_id} onChange={e => setForm({ ...form, patient_id: e.target.value })} disabled={!!editAppointment}>
                    <option value="">Select patient</option>
                    {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
                  </select>
                </div>
                <div className="form-group"><label className="required">Provider</label>
                  <select value={form.provider_id} onChange={e => setForm({ ...form, provider_id: e.target.value })}>
                    <option value="">Select provider</option>
                    {providers.map(p => <option key={p.id} value={p.id}>Dr. {p.first_name} {p.last_name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="required">Date/Time</label><input type="datetime-local" value={form.appointment_datetime} onChange={e => setForm({ ...form, appointment_datetime: e.target.value })} /></div>
                <div className="form-group"><label className="required">Duration (min)</label><input type="number" min={5} max={480} value={form.duration_minutes} onChange={e => setForm({ ...form, duration_minutes: Number(e.target.value) })} /></div>
              </div>
              <div className="form-group"><label className="required">Type</label>
                <select value={form.appointment_type} onChange={e => setForm({ ...form, appointment_type: e.target.value as AppointmentCreate['appointment_type'] })}>
                  {APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group"><label>Reason for Visit</label><textarea value={form.reason_for_visit || ''} onChange={e => setForm({ ...form, reason_for_visit: e.target.value })} /></div>
              <div className="form-group"><label>Notes</label><textarea value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editAppointment ? handleUpdate : handleCreate}>{editAppointment ? 'Update' : 'Schedule'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}