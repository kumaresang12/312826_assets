import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_appointments, create_appointment, update_appointment, delete_appointment, cancel_appointment, reschedule_appointment, list_providers, list_patients } from '../api-client';
import type { AppointmentResponse, AppointmentCreate, AppointmentUpdate, AppointmentListParams, AppointmentStatus, AppointmentType, ProviderResponse, PatientResponse, RescheduleInput, CancelInput } from '../types';
import { APPOINTMENT_STATUS_OPTIONS, APPOINTMENT_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function AppointmentsPage() {
  const [searchParams] = useSearchParams();
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [providers, setProviders] = useState<ProviderResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AppointmentListParams>(() => {
    const f: AppointmentListParams = {};
    const sd = searchParams.get('start_date');
    const ed = searchParams.get('end_date');
    if (sd) f.start_date = sd;
    if (ed) f.end_date = ed;
    return f;
  });
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<AppointmentResponse | null>(null);
  const [form, setForm] = useState<AppointmentCreate>({ patient_id: '', provider_id: '', appointment_date: '', start_time: '', end_time: '', appointment_type: 'CONSULTATION' });
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [rescheduleModal, setRescheduleModal] = useState<AppointmentResponse | null>(null);
  const [rescheduleForm, setRescheduleForm] = useState<RescheduleInput>({ appointment_date: '', start_time: '', end_time: '' });
  const [cancelModal, setCancelModal] = useState<AppointmentResponse | null>(null);
  const [cancelForm, setCancelForm] = useState<CancelInput>({ cancellation_reason: '' });
  const loadData = async (params: AppointmentListParams) => {
    setLoading(true);
    try {
      const [apt, prov, pat] = await Promise.all([
        list_appointments({ ...params, page, page_size: 20 }),
        list_providers({ page_size: 100 }),
        list_patients({ page_size: 100 })
      ]);
      setAppointments(apt.items);
      setTotalPages(apt.total_pages);
      setProviders(prov.items);
      setPatients(pat.items);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters, page]);
  const showToast = (msg: string, type: 'success' | 'error') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const openCreate = () => { setEditItem(null); setForm({ patient_id: '', provider_id: '', appointment_date: '', start_time: '', end_time: '', appointment_type: 'CONSULTATION' }); setModalOpen(true); };
  const openEdit = (item: AppointmentResponse) => { setEditItem(item); setForm({ patient_id: item.patient_id, provider_id: item.provider_id, appointment_date: item.appointment_date, start_time: item.start_time, end_time: item.end_time, appointment_type: item.appointment_type, reason: item.reason || '', notes: item.notes || '' }); setModalOpen(true); };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const upd: AppointmentUpdate = { appointment_date: form.appointment_date, start_time: form.start_time, end_time: form.end_time, appointment_type: form.appointment_type, reason: form.reason, notes: form.notes };
        const res = await update_appointment(editItem.id, upd);
        setAppointments(prev => prev.map(a => a.id === res.id ? res : a));
        showToast('Appointment updated', 'success');
      } else {
        const res = await create_appointment(form);
        setAppointments(prev => [...prev, res]);
        showToast('Appointment created', 'success');
      }
      setModalOpen(false);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this appointment?')) return;
    try { await delete_appointment(id); setAppointments(prev => prev.filter(a => a.id !== id)); showToast('Appointment deleted', 'success'); }
    catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleReschedule = async () => {
    if (!rescheduleModal) return;
    setSaving(true);
    try {
      const res = await reschedule_appointment(rescheduleModal.id, rescheduleForm);
      setAppointments(prev => prev.map(a => a.id === res.id ? res : a));
      showToast('Appointment rescheduled', 'success');
      setRescheduleModal(null);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const handleCancel = async () => {
    if (!cancelModal) return;
    setSaving(true);
    try {
      const res = await cancel_appointment(cancelModal.id, cancelForm);
      setAppointments(prev => prev.map(a => a.id === res.id ? res : a));
      showToast('Appointment cancelled', 'success');
      setCancelModal(null);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const openReschedule = (apt: AppointmentResponse) => { setRescheduleForm({ appointment_date: apt.appointment_date, start_time: apt.start_time, end_time: apt.end_time }); setRescheduleModal(apt); };
  const openCancel = (apt: AppointmentResponse) => { setCancelForm({ cancellation_reason: '' }); setCancelModal(apt); };
  const getStatusBadge = (status: AppointmentStatus) => {
    const map: Record<AppointmentStatus, string> = { SCHEDULED: 'badge-blue', CONFIRMED: 'badge-indigo', IN_PROGRESS: 'badge-yellow', COMPLETED: 'badge-green', CANCELLED: 'badge-red', NO_SHOW: 'badge-gray' };
    return <span className={`badge ${map[status]}`}>{status}</span>;
  };
  const getTypeBadge = (type: AppointmentType) => {
    const map: Record<AppointmentType, string> = { CONSULTATION: 'badge-blue', FOLLOW_UP: 'badge-purple', PROCEDURE: 'badge-orange', EMERGENCY: 'badge-red' };
    return <span className={`badge ${map[type]}`}>{type}</span>;
  };
  const columns: Column<AppointmentResponse>[] = [
    { key: 'appointment_date', header: 'Date' },
    { key: 'start_time', header: 'Start', render: v => v },
    { key: 'end_time', header: 'End', render: v => v },
    { key: 'patient_name', header: 'Patient' },
    { key: 'provider_name', header: 'Provider' },
    { key: 'appointment_type', header: 'Type', render: (_, row) => getTypeBadge(row.appointment_type) },
    { key: 'status', header: 'Status', render: (_, row) => getStatusBadge(row.status) },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointments</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Appointment</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Provider</label>
          <select className="select" value={filters.provider_id || ''} onChange={e => { setPage(1); setFilters(f => ({ ...f, provider_id: e.target.value || undefined })); }}>
            <option value="">All Providers</option>
            {providers.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Patient</label>
          <select className="select" value={filters.patient_id || ''} onChange={e => { setPage(1); setFilters(f => ({ ...f, patient_id: e.target.value || undefined })); }}>
            <option value="">All Patients</option>
            {patients.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select className="select" value={filters.status || ''} onChange={e => { setPage(1); setFilters(f => ({ ...f, status: e.target.value as AppointmentStatus || undefined })); }}>
            <option value="">All</option>
            {APPOINTMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Type</label>
          <select className="select" value={filters.appointment_type || ''} onChange={e => { setPage(1); setFilters(f => ({ ...f, appointment_type: e.target.value as AppointmentType || undefined })); }}>
            <option value="">All</option>
            {APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Start Date</label>
          <input type="date" className="input" value={filters.start_date || ''} onChange={e => { setPage(1); setFilters(f => ({ ...f, start_date: e.target.value || undefined })); }} />
        </div>
        <div className="filter-group">
          <label>End Date</label>
          <input type="date" className="input" value={filters.end_date || ''} onChange={e => { setPage(1); setFilters(f => ({ ...f, end_date: e.target.value || undefined })); }} />
        </div>
      </div>
      <DataTable data={appointments} columns={columns} loading={loading} emptyMessage="No appointments found" actions={row => (
        <>
          <button className="action-btn edit" title="Edit" onClick={() => openEdit(row)}>✏️</button>
          <button className="action-btn reschedule" title="Reschedule" onClick={() => openReschedule(row)}>📅</button>
          {row.status !== 'CANCELLED' && row.status !== 'COMPLETED' && (
            <button className="action-btn cancel" title="Cancel" onClick={() => openCancel(row)}>❌</button>
          )}
          <button className="action-btn delete" title="Delete" onClick={() => handleDelete(row.id)}>🗑️</button>
        </>
      )} />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
          <span className="pagination-info">Page {page} of {totalPages}</span>
          <button className="pagination-btn" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editItem ? 'Edit Appointment' : 'New Appointment'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              {!editItem && (
                <div className="form-row">
                  <div className="form-group">
                    <label className="required">Patient</label>
                    <select className="select" value={form.patient_id} onChange={e => setForm(f => ({ ...f, patient_id: e.target.value }))}>
                      <option value="">Select Patient</option>
                      {patients.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="required">Provider</label>
                    <select className="select" value={form.provider_id} onChange={e => setForm(f => ({ ...f, provider_id: e.target.value }))}>
                      <option value="">Select Provider</option>
                      {providers.map(p => <option key={p.id} value={p.id}>{p.full_name} - {p.specialization}</option>)}
                    </select>
                  </div>
                </div>
              )}
              <div className="form-group"><label className="required">Date</label><input type="date" className="input" value={form.appointment_date} onChange={e => setForm(f => ({ ...f, appointment_date: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label className="required">Start Time</label><input type="time" className="input" value={form.start_time} onChange={e => setForm(f => ({ ...f, start_time: e.target.value }))} /></div>
                <div className="form-group"><label className="required">End Time</label><input type="time" className="input" value={form.end_time} onChange={e => setForm(f => ({ ...f, end_time: e.target.value }))} /></div>
              </div>
              <div className="form-group">
                <label className="required">Type</label>
                <select className="select" value={form.appointment_type} onChange={e => setForm(f => ({ ...f, appointment_type: e.target.value as AppointmentType }))}>
                  {APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group"><label>Reason</label><input type="text" className="input" value={form.reason || ''} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} /></div>
              <div className="form-group"><label>Notes</label><textarea value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving || !form.appointment_date || !form.start_time || !form.end_time || (!editItem && (!form.patient_id || !form.provider_id))} onClick={handleSubmit}>{saving ? 'Saving...' : (editItem ? 'Update' : 'Create')}</button>
            </div>
          </div>
        </div>
      )}
      {rescheduleModal && (
        <div className="modal-overlay" onClick={() => setRescheduleModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Reschedule Appointment</h2>
              <button className="modal-close" onClick={() => setRescheduleModal(null)}>×</button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem', color: 'var(--gray-600)' }}>Patient: {rescheduleModal.patient_name} | Provider: {rescheduleModal.provider_name}</p>
              <div className="form-group"><label className="required">New Date</label><input type="date" className="input" value={rescheduleForm.appointment_date} onChange={e => setRescheduleForm(f => ({ ...f, appointment_date: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label className="required">Start Time</label><input type="time" className="input" value={rescheduleForm.start_time} onChange={e => setRescheduleForm(f => ({ ...f, start_time: e.target.value }))} /></div>
                <div className="form-group"><label className="required">End Time</label><input type="time" className="input" value={rescheduleForm.end_time} onChange={e => setRescheduleForm(f => ({ ...f, end_time: e.target.value }))} /></div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setRescheduleModal(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving || !rescheduleForm.appointment_date || !rescheduleForm.start_time || !rescheduleForm.end_time} onClick={handleReschedule}>{saving ? 'Saving...' : 'Reschedule'}</button>
            </div>
          </div>
        </div>
      )}
      {cancelModal && (
        <div className="modal-overlay" onClick={() => setCancelModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Cancel Appointment</h2>
              <button className="modal-close" onClick={() => setCancelModal(null)}>×</button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem', color: 'var(--gray-600)' }}>Patient: {cancelModal.patient_name} | Date: {cancelModal.appointment_date} at {cancelModal.start_time}</p>
              <div className="form-group"><label className="required">Cancellation Reason</label><textarea value={cancelForm.cancellation_reason} onChange={e => setCancelForm({ cancellation_reason: e.target.value })} placeholder="Enter reason for cancellation..." /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setCancelModal(null)}>Back</button>
              <button className="btn btn-danger" disabled={saving || !cancelForm.cancellation_reason} onClick={handleCancel}>{saving ? 'Cancelling...' : 'Cancel Appointment'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}