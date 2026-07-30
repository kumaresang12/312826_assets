import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_appointments, create_appointment, update_appointment, get_appointment, list_patients, list_providers } from '../api-client';
import type { AppointmentResponse, AppointmentCreateRequest, AppointmentUpdateRequest, AppointmentListParams, AppointmentType, AppointmentStatus, UpdateStatus, PatientResponse, ProviderResponse } from '../types';
import { APPOINTMENT_TYPE_OPTIONS, APPOINTMENT_STATUS_OPTIONS, UPDATE_STATUS_OPTIONS } from '../types';
const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30'];
export default function AppointmentsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<AppointmentListParams>({ page: 1, page_size: 20 });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<AppointmentResponse | null>(null);
  const [detailAppointment, setDetailAppointment] = useState<AppointmentResponse | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [providers, setProviders] = useState<ProviderResponse[]>([]);
  const [createForm, setCreateForm] = useState<AppointmentCreateRequest>({ patient_id: '', provider_id: '', appointment_date: '', start_time: '09:00', appointment_type: 'consultation', reason: '' });
  const [editForm, setEditForm] = useState<AppointmentUpdateRequest>({ appointment_date: '', start_time: '', appointment_type: 'consultation', reason: '', status: 'scheduled' });
  const [saving, setSaving] = useState(false);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadAppointments = useCallback(async (params: AppointmentListParams) => {
    setLoading(true);
    try {
      const res = await list_appointments(params);
      setAppointments(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, []);
  const loadDetail = useCallback(async (appointmentId: string) => {
    try {
      const a = await get_appointment(appointmentId);
      setDetailAppointment(a);
    } catch (e) {
      showToast((e as Error).message, 'error');
      navigate('/appointments');
    }
  }, [navigate]);
  const loadPatientsAndProviders = useCallback(async () => {
    try {
      const [pRes, prRes] = await Promise.all([list_patients({ page_size: 100 }), list_providers({ page_size: 100 })]);
      setPatients(pRes.items);
      setProviders(prRes.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  }, []);
  useEffect(() => {
    loadPatientsAndProviders();
  }, [loadPatientsAndProviders]);
  useEffect(() => {
    if (id) {
      loadDetail(id);
    } else {
      setDetailAppointment(null);
      loadAppointments(filters);
    }
  }, [id, filters, loadAppointments, loadDetail]);
  const isWeekday = (dateStr: string) => {
    const d = new Date(dateStr);
    const day = d.getDay();
    return day !== 0 && day !== 6;
  };
  const handleCreate = async () => {
    if (!isWeekday(createForm.appointment_date)) {
      showToast('Appointments can only be scheduled on weekdays', 'error');
      return;
    }
    setSaving(true);
    try {
      await create_appointment(createForm);
      showToast('Appointment booked successfully', 'success');
      setShowCreateModal(false);
      setCreateForm({ patient_id: '', provider_id: '', appointment_date: '', start_time: '09:00', appointment_type: 'consultation', reason: '' });
      loadAppointments(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleEdit = async () => {
    if (!selectedAppointment) return;
    if (editForm.appointment_date && !isWeekday(editForm.appointment_date)) {
      showToast('Appointments can only be scheduled on weekdays', 'error');
      return;
    }
    setSaving(true);
    try {
      await update_appointment(selectedAppointment.id, editForm);
      showToast('Appointment updated successfully', 'success');
      setShowEditModal(false);
      setSelectedAppointment(null);
      if (id) loadDetail(id);
      else loadAppointments(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const openEdit = (appointment: AppointmentResponse) => {
    setSelectedAppointment(appointment);
    setEditForm({ appointment_date: appointment.appointment_date, start_time: appointment.start_time, appointment_type: appointment.appointment_type, reason: appointment.reason, status: appointment.status as UpdateStatus });
    setShowEditModal(true);
  };
  const columns: Column<AppointmentResponse>[] = [
    { key: 'appointment_date', header: 'Date' },
    { key: 'start_time', header: 'Time' },
    { key: 'patient_name', header: 'Patient' },
    { key: 'provider_name', header: 'Provider' },
    { key: 'appointment_type', header: 'Type', render: v => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> }
  ];
  if (detailAppointment) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Appointment Details</h1>
        </div>
        <div className="card">
          <div className="detail-header">
            <div>
              <span className={`pill pill-${detailAppointment.status}`}>{detailAppointment.status.replace('_', ' ')}</span>
              <h2 style={{ marginTop: '0.5rem' }}>{detailAppointment.appointment_date} at {detailAppointment.start_time}</h2>
            </div>
            <div className="detail-actions">
              <button className="btn btn-secondary" onClick={() => navigate('/appointments')}>← Back</button>
              {detailAppointment.status !== 'cancelled' && (
                <>
                  <button className="btn btn-primary" onClick={() => openEdit(detailAppointment)}>Edit</button>
                  <button className="btn btn-danger" onClick={() => navigate(`/appointments/${detailAppointment.id}/cancel`)}>Cancel Appointment</button>
                </>
              )}
            </div>
          </div>
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Patient</div><div className="detail-value">{detailAppointment.patient_name}</div></div>
            <div className="detail-item"><div className="detail-label">Provider</div><div className="detail-value">{detailAppointment.provider_name}</div></div>
            <div className="detail-item"><div className="detail-label">Type</div><div className="detail-value"><span className={`pill pill-${detailAppointment.appointment_type}`}>{detailAppointment.appointment_type.replace('_', ' ')}</span></div></div>
            <div className="detail-item"><div className="detail-label">Duration</div><div className="detail-value">{detailAppointment.start_time} - {detailAppointment.end_time}</div></div>
            <div className="detail-item" style={{ gridColumn: '1 / -1' }}><div className="detail-label">Reason</div><div className="detail-value">{detailAppointment.reason || '-'}</div></div>
            {detailAppointment.cancellation_reason && (
              <div className="detail-item" style={{ gridColumn: '1 / -1' }}><div className="detail-label">Cancellation Reason</div><div className="detail-value">{detailAppointment.cancellation_reason}</div></div>
            )}
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(detailAppointment.created_at).toLocaleString()}</div></div>
            <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(detailAppointment.updated_at).toLocaleString()}</div></div>
          </div>
        </div>
        {showEditModal && (
          <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header"><h3 className="modal-title">Edit Appointment</h3><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Date</label><input className="form-input" type="date" value={editForm.appointment_date || ''} onChange={e => setEditForm({ ...editForm, appointment_date: e.target.value })} /></div>
                  <div className="form-group"><label className="form-label">Time</label><select className="form-select" value={editForm.start_time || ''} onChange={e => setEditForm({ ...editForm, start_time: e.target.value })}>{TIME_SLOTS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
                </div>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Type</label><select className="form-select" value={editForm.appointment_type || ''} onChange={e => setEditForm({ ...editForm, appointment_type: e.target.value as AppointmentType })}>{APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
                  <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as UpdateStatus })}>{UPDATE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
                </div>
                <div className="form-group"><label className="form-label">Reason</label><textarea className="form-textarea" value={editForm.reason || ''} onChange={e => setEditForm({ ...editForm, reason: e.target.value || null })} /></div>
              </div>
              <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEdit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
            </div>
          </div>
        )}
        {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointments</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Book Appointment</button>
      </div>
      <div className="card">
        <div className="filters-bar">
          <div className="filter-group">
            <label className="filter-label">Patient</label>
            <select className="select" value={filters.patient_id || ''} onChange={e => setFilters(f => ({ ...f, patient_id: e.target.value || undefined, page: 1 }))}>
              <option value="">All</option>
              {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Provider</label>
            <select className="select" value={filters.provider_id || ''} onChange={e => setFilters(f => ({ ...f, provider_id: e.target.value || undefined, page: 1 }))}>
              <option value="">All</option>
              {providers.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select className="select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as AppointmentStatus || undefined, page: 1 }))}>
              <option value="">All</option>
              {APPOINTMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Type</label>
            <select className="select" value={filters.appointment_type || ''} onChange={e => setFilters(f => ({ ...f, appointment_type: e.target.value as AppointmentType || undefined, page: 1 }))}>
              <option value="">All</option>
              {APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">From</label>
            <input className="input" type="date" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
          </div>
          <div className="filter-group">
            <label className="filter-label">To</label>
            <input className="input" type="date" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
          </div>
        </div>
        <DataTable<AppointmentResponse>
          data={appointments}
          columns={columns}
          loading={loading}
          emptyMessage="No appointments found"
          onRowClick={a => navigate(`/appointments/${a.id}`)}
          actions={a => (
            <>
              <button className="icon-btn" title="Edit" onClick={() => openEdit(a)}>✏️</button>
              {a.status !== 'cancelled' && (
                <button className="icon-btn danger" title="Cancel" onClick={() => navigate(`/appointments/${a.id}/cancel`)}>❌</button>
              )}
            </>
          )}
        />
        {totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Page {page} of {totalPages} ({total} total)</div>
            <div className="pagination-buttons">
              <button className="btn btn-sm btn-secondary" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <button className="btn btn-sm btn-secondary" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Book Appointment</h3><button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Patient</label><select className="form-select" value={createForm.patient_id} onChange={e => setCreateForm({ ...createForm, patient_id: e.target.value })}><option value="">Select patient...</option>{patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Provider</label><select className="form-select" value={createForm.provider_id} onChange={e => setCreateForm({ ...createForm, provider_id: e.target.value })}><option value="">Select provider...</option>{providers.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}</select></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Date (weekdays only)</label><input className="form-input" type="date" value={createForm.appointment_date} onChange={e => setCreateForm({ ...createForm, appointment_date: e.target.value })} /></div>
                <div className="form-group"><label className="form-label required">Time</label><select className="form-select" value={createForm.start_time} onChange={e => setCreateForm({ ...createForm, start_time: e.target.value })}>{TIME_SLOTS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              </div>
              <div className="form-group"><label className="form-label required">Type</label><select className="form-select" value={createForm.appointment_type} onChange={e => setCreateForm({ ...createForm, appointment_type: e.target.value as AppointmentType })}>{APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Reason</label><textarea className="form-textarea" value={createForm.reason || ''} onChange={e => setCreateForm({ ...createForm, reason: e.target.value || null })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate} disabled={saving}>{saving ? 'Booking...' : 'Book'}</button></div>
          </div>
        </div>
      )}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Appointment</h3><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">Date</label><input className="form-input" type="date" value={editForm.appointment_date || ''} onChange={e => setEditForm({ ...editForm, appointment_date: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Time</label><select className="form-select" value={editForm.start_time || ''} onChange={e => setEditForm({ ...editForm, start_time: e.target.value })}>{TIME_SLOTS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Type</label><select className="form-select" value={editForm.appointment_type || ''} onChange={e => setEditForm({ ...editForm, appointment_type: e.target.value as AppointmentType })}>{APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as UpdateStatus })}>{UPDATE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              </div>
              <div className="form-group"><label className="form-label">Reason</label><textarea className="form-textarea" value={editForm.reason || ''} onChange={e => setEditForm({ ...editForm, reason: e.target.value || null })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEdit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}