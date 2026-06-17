import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_appointments, create_appointment, update_appointment, delete_appointment, update_appointment_status, list_patients, list_providers } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { APPOINTMENT_STATUS_OPTIONS, APPOINTMENT_TYPE_OPTIONS } from '../types';
import type { AppointmentResponse, AppointmentCreate, AppointmentUpdate, AppointmentListParams, PatientResponse, ProviderResponse, AppointmentStatus } from '../types';
export default function AppointmentsPage() {
  const [searchParams] = useSearchParams();
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [providers, setProviders] = useState<ProviderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<AppointmentListParams>({
    patient_id: searchParams.get('patient_id') || undefined,
    provider_id: searchParams.get('provider_id') || undefined,
    status: searchParams.get('status') as AppointmentListParams['status'] || undefined,
    appointment_type: searchParams.get('appointment_type') as AppointmentListParams['appointment_type'] || undefined,
    date_from: searchParams.get('date_from') || undefined,
    date_to: searchParams.get('date_to') || undefined,
    page: 1, page_size: 20
  });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<AppointmentResponse | null>(null);
  const [form, setForm] = useState<AppointmentCreate>({
    patient_id: '', provider_id: '', scheduled_at: '', duration_minutes: 30, appointment_type: 'in_person', reason: '', notes: null
  });
  const [submitting, setSubmitting] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);
  useEffect(() => {
    const loadDropdowns = async () => {
      try {
        const [patientsData, providersData] = await Promise.all([
          list_patients({ page_size: 100 }),
          list_providers({ page_size: 100 })
        ]);
        setPatients(patientsData.items);
        setProviders(providersData.items);
      } catch (e) {
        console.error('Failed to load dropdowns', e);
      }
    };
    loadDropdowns();
  }, []);
  useEffect(() => {
    loadAppointments();
  }, [filters]);
  const loadAppointments = async () => {
    setLoading(true);
    try {
      const data = await list_appointments(filters);
      setAppointments(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_appointment(form);
      setShowModal(false);
      resetForm();
      loadAppointments();
      showToast('Appointment scheduled successfully');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleUpdate = async () => {
    if (!editingAppointment) return;
    setSubmitting(true);
    try {
      const updateData: AppointmentUpdate = {
        provider_id: form.provider_id, scheduled_at: form.scheduled_at, duration_minutes: form.duration_minutes,
        appointment_type: form.appointment_type, reason: form.reason, notes: form.notes
      };
      await update_appointment(editingAppointment.id, updateData);
      setShowModal(false);
      setEditingAppointment(null);
      resetForm();
      loadAppointments();
      showToast('Appointment updated successfully');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleStatusChange = async (id: string, status: AppointmentStatus) => {
    setUpdatingStatus(id);
    try {
      await update_appointment_status(id, status);
      loadAppointments();
      showToast('Status updated');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setUpdatingStatus(null);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to cancel this appointment?')) return;
    try {
      await delete_appointment(id);
      loadAppointments();
      showToast('Appointment cancelled');
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const openEdit = (appointment: AppointmentResponse) => {
    setEditingAppointment(appointment);
    setForm({
      patient_id: appointment.patient_id, provider_id: appointment.provider_id,
      scheduled_at: appointment.scheduled_at.slice(0, 16), duration_minutes: appointment.duration_minutes,
      appointment_type: appointment.appointment_type, reason: appointment.reason, notes: appointment.notes
    });
    setShowModal(true);
  };
  const resetForm = () => {
    setForm({ patient_id: '', provider_id: '', scheduled_at: '', duration_minutes: 30, appointment_type: 'in_person', reason: '', notes: null });
  };
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const formatDateTime = (dt: string) => new Date(dt).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = {
      scheduled: 'pill-blue', confirmed: 'pill-teal', checked_in: 'pill-purple',
      in_progress: 'pill-orange', completed: 'pill-green', cancelled: 'pill-red', no_show: 'pill-gray'
    };
    return colors[status] || 'pill-gray';
  };
  const columns: Column<AppointmentResponse>[] = [
    { key: 'appointment_number', header: 'Appointment #' },
    { key: 'patient_name', header: 'Patient Name' },
    { key: 'provider_name', header: 'Provider' },
    { key: 'scheduled_at', header: 'Date/Time', render: v => formatDateTime(v as string) },
    { key: 'appointment_type', header: 'Type', render: v => (
      <span className={v === 'in_person' ? 'badge badge-solid' : 'badge badge-outline'}>
        {v === 'telehealth' && '📹 '}{String(v).replace('_', ' ')}
      </span>
    )},
    { key: 'reason', header: 'Reason' },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select
        className={`pill ${getStatusPill(v as string)}`}
        value={v as string}
        disabled={updatingStatus === row.id}
        onChange={e => handleStatusChange(row.id, e.target.value as AppointmentStatus)}
        style={{ cursor: 'pointer', border: 'none', background: 'inherit' }}
      >
        {APPOINTMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
      </select>
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn btn-sm btn-secondary" onClick={() => openEdit(row)}>Edit</button>
        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>Cancel</button>
      </div>
    )}
  ];
  if (error) return <div className="error">{error}</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointments</h1>
        <button className="btn btn-primary" onClick={() => { setEditingAppointment(null); resetForm(); setShowModal(true); }}>+ Schedule Appointment</button>
      </div>
      <div className="card">
        <div className="filters">
          <select className="filter-select" value={filters.patient_id || ''} onChange={e => setFilters(f => ({ ...f, patient_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Patients</option>
            {patients.map(p => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name} ({p.mrn})</option>)}
          </select>
          <select className="filter-select" value={filters.provider_id || ''} onChange={e => setFilters(f => ({ ...f, provider_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Providers</option>
            {providers.map(p => <option key={p.id} value={p.id}>Dr. {p.last_name}, {p.first_name} - {p.specialty}</option>)}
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
        <DataTable data={appointments} columns={columns} loading={loading} emptyMessage="No appointments found." />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
            <span>Page {filters.page} of {totalPages} ({total} total)</span>
            <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingAppointment ? 'Edit Appointment' : 'Schedule Appointment'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Patient</label>
                <select className="form-select" value={form.patient_id} disabled={!!editingAppointment} onChange={e => setForm(f => ({ ...f, patient_id: e.target.value }))}>
                  <option value="">Select Patient</option>
                  {patients.map(p => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name} ({p.mrn})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Provider</label>
                <select className="form-select" value={form.provider_id} onChange={e => setForm(f => ({ ...f, provider_id: e.target.value }))}>
                  <option value="">Select Provider</option>
                  {providers.map(p => <option key={p.id} value={p.id}>Dr. {p.last_name}, {p.first_name} - {p.specialty}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Date & Time</label>
                  <input type="datetime-local" className="form-input" value={form.scheduled_at} onChange={e => setForm(f => ({ ...f, scheduled_at: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Duration (minutes)</label>
                  <input type="number" className="form-input" min="15" max="240" value={form.duration_minutes} onChange={e => setForm(f => ({ ...f, duration_minutes: Number(e.target.value) }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Appointment Type</label>
                <select className="form-select" value={form.appointment_type} onChange={e => setForm(f => ({ ...f, appointment_type: e.target.value as AppointmentCreate['appointment_type'] }))}>
                  {APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Reason</label>
                <textarea className="form-textarea" value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={editingAppointment ? handleUpdate : handleCreate}>
                {submitting ? 'Saving...' : editingAppointment ? 'Update' : 'Schedule'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}