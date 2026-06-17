import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_appointments, create_appointment, update_appointment, delete_appointment, update_appointment_status, list_patients, list_providers } from '../api-client';
import type { AppointmentResponse, AppointmentCreate, AppointmentUpdate, AppointmentListParams, PatientResponse, ProviderResponse, AppointmentStatus, AppointmentType } from '../types';
import { APPOINTMENT_STATUS_OPTIONS, APPOINTMENT_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatDateTime(dt: string): string {
  return new Date(dt).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}
export default function AppointmentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<AppointmentListParams>({ page: 1, page_size: 20, date_from: searchParams.get('date_from') || undefined, date_to: searchParams.get('date_to') || undefined, status: searchParams.get('status') as AppointmentStatus || undefined });
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [providers, setProviders] = useState<ProviderResponse[]>([]);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editAppt, setEditAppt] = useState<AppointmentResponse | null>(null);
  const [form, setForm] = useState<AppointmentCreate>({ patient_id: '', provider_id: '', appointment_datetime: '', appointment_type: 'follow_up', duration_minutes: 30 });
  const [saving, setSaving] = useState(false);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const loadData = async (params: AppointmentListParams) => {
    setLoading(true);
    try {
      const res = await list_appointments(params);
      setAppointments(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => {
    const load = async () => {
      try {
        const [p, pr] = await Promise.all([list_patients({ page_size: 100 }), list_providers({ page_size: 100, status: 'active' })]);
        setPatients(p.items);
        setProviders(pr.items);
      } catch (e) {
        console.error(e);
      }
    };
    load();
  }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreate = () => {
    setEditAppt(null);
    setForm({ patient_id: '', provider_id: '', appointment_datetime: '', appointment_type: 'follow_up', duration_minutes: 30 });
    setModalOpen(true);
  };
  const openEdit = (a: AppointmentResponse) => {
    setEditAppt(a);
    setForm({ patient_id: a.patient_id, provider_id: a.provider_id, appointment_datetime: a.appointment_datetime.slice(0, 16), appointment_type: a.appointment_type, duration_minutes: a.duration_minutes, reason_for_visit: a.reason_for_visit, notes: a.notes });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editAppt) {
        const updated = await update_appointment(editAppt.id, form as AppointmentUpdate);
        setAppointments(prev => prev.map(a => a.id === editAppt.id ? updated : a));
        setToast({ msg: 'Appointment updated', type: 'success' });
      } else {
        const created = await create_appointment(form);
        setAppointments(prev => [created, ...prev]);
        setTotal(t => t + 1);
        setToast({ msg: 'Appointment scheduled', type: 'success' });
      }
      setModalOpen(false);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const handleCancel = async (a: AppointmentResponse) => {
    if (!window.confirm('Cancel this appointment?')) return;
    try {
      await delete_appointment(a.id);
      setAppointments(prev => prev.map(ap => ap.id === a.id ? { ...ap, status: 'cancelled' as AppointmentStatus } : ap));
      setToast({ msg: 'Appointment cancelled', type: 'success' });
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    }
  };
  const handleStatusChange = async (id: string, status: AppointmentStatus) => {
    try {
      const updated = await update_appointment_status(id, status);
      setAppointments(prev => prev.map(a => a.id === id ? updated : a));
      setToast({ msg: 'Status updated', type: 'success' });
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    }
    setStatusDropdown(null);
  };
  const columns: Column<AppointmentResponse>[] = [
    { key: 'appointment_datetime', header: 'Date/Time', render: v => formatDateTime(v as string) },
    { key: 'patient_name', header: 'Patient Name' },
    { key: 'patient_mrn', header: 'Patient MRN' },
    { key: 'provider_name', header: 'Provider' },
    { key: 'appointment_type', header: 'Type', render: v => <span className={`pill pill-${v}`}>{(v as string).replace(/_/g, ' ')}</span> },
    { key: 'duration_minutes', header: 'Duration', render: v => `${v} min` },
    { key: 'status', header: 'Status', render: (v, row) => (
      <div className="status-dropdown">
        <span className={`pill pill-${v}`} style={{ cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}>{(v as string).replace(/_/g, ' ')} ▼</span>
        {statusDropdown === row.id && (
          <div className="status-dropdown-menu" onClick={e => e.stopPropagation()}>
            {APPOINTMENT_STATUS_OPTIONS.map(s => <div key={s} className="status-dropdown-item" onClick={() => handleStatusChange(row.id, s)}>{s.replace(/_/g, ' ')}</div>)}
          </div>
        )}
      </div>
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="icon-btn" title="View" onClick={(e) => { e.stopPropagation(); navigate(`/appointments/${row.id}`); }}>👁️</button>
        <button className="icon-btn" title="Edit" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>✏️</button>
        <button className="icon-btn danger" title="Cancel" onClick={(e) => { e.stopPropagation(); handleCancel(row); }}>❌</button>
      </div>
    )},
  ];
  return (
    <div onClick={() => setStatusDropdown(null)}>
      <div className="page-header">
        <h1 className="page-title">Appointments</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Schedule Appointment</button>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.provider_id || ''} onChange={e => setFilters(f => ({ ...f, provider_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Providers</option>
          {providers.map(p => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as AppointmentStatus || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {APPOINTMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.appointment_type || ''} onChange={e => setFilters(f => ({ ...f, appointment_type: e.target.value as AppointmentType || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
        </select>
        <input type="date" className="filter-input" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
        <input type="date" className="filter-input" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
      </div>
      <DataTable data={appointments} columns={columns} keyField="id" loading={loading} emptyMessage="No appointments found." page={filters.page} pageSize={filters.page_size} total={total} onPageChange={p => setFilters(f => ({ ...f, page: p }))} />
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editAppt ? 'Edit Appointment' : 'Schedule Appointment'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Patient</label><select className="form-select" value={form.patient_id} onChange={e => setForm(f => ({ ...f, patient_id: e.target.value }))} disabled={!!editAppt}><option value="">Select patient</option>{patients.map(p => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name} ({p.mrn})</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Provider</label><select className="form-select" value={form.provider_id} onChange={e => setForm(f => ({ ...f, provider_id: e.target.value }))}><option value="">Select provider</option>{providers.map(p => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Date & Time</label><input type="datetime-local" className="form-input" value={form.appointment_datetime} onChange={e => setForm(f => ({ ...f, appointment_datetime: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label required">Type</label><select className="form-select" value={form.appointment_type} onChange={e => setForm(f => ({ ...f, appointment_type: e.target.value as AppointmentType }))}>{APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}</select></div>
              </div>
              <div className="form-group"><label className="form-label required">Duration (minutes)</label><select className="form-select" value={form.duration_minutes} onChange={e => setForm(f => ({ ...f, duration_minutes: Number(e.target.value) }))}>{[15, 30, 45, 60, 90, 120].map(d => <option key={d} value={d}>{d}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Reason for Visit</label><textarea className="form-textarea" value={form.reason_for_visit || ''} onChange={e => setForm(f => ({ ...f, reason_for_visit: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}