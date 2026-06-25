import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_appointments, create_appointment, update_appointment, delete_appointment, list_patients, list_providers } from '../api-client';
import type { AppointmentResponse, AppointmentCreate, AppointmentUpdate, AppointmentListParams, PatientResponse, ProviderResponse } from '../types';
import { APPOINTMENT_STATUS_OPTIONS, APPOINTMENT_TYPE_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function AppointmentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [providers, setProviders] = useState<ProviderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<AppointmentListParams>({
    page: 1,
    page_size: 20,
    date_from: searchParams.get('date_from') || undefined,
    date_to: searchParams.get('date_to') || undefined,
    status: (searchParams.get('status') as AppointmentListParams['status']) || undefined,
  });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editAppointment, setEditAppointment] = useState<AppointmentResponse | null>(null);
  const [form, setForm] = useState<AppointmentCreate>({ patient_id: '', provider_id: '', scheduled_at: '', duration_minutes: 30, appointment_type: 'consultation' });
  const [submitting, setSubmitting] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);
  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [patientsRes, providersRes] = await Promise.all([
          list_patients({ page_size: 100 }),
          list_providers({ page_size: 100 }),
        ]);
        setPatients(patientsRes.items);
        setProviders(providersRes.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadOptions();
  }, []);
  useEffect(() => {
    loadData();
  }, [filters]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_appointments(filters);
      setAppointments(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const openCreate = () => {
    setEditAppointment(null);
    setForm({ patient_id: '', provider_id: '', scheduled_at: '', duration_minutes: 30, appointment_type: 'consultation' });
    setModalOpen(true);
  };
  const openEdit = (appt: AppointmentResponse) => {
    setEditAppointment(appt);
    setForm({
      patient_id: appt.patient_id,
      provider_id: appt.provider_id,
      scheduled_at: appt.scheduled_at.slice(0, 16),
      duration_minutes: appt.duration_minutes,
      appointment_type: appt.appointment_type,
      reason: appt.reason || undefined,
      notes: appt.notes || undefined,
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editAppointment) {
        const updateData: AppointmentUpdate = {
          scheduled_at: form.scheduled_at,
          duration_minutes: form.duration_minutes,
          appointment_type: form.appointment_type,
          reason: form.reason,
          notes: form.notes,
        };
        await update_appointment(editAppointment.id, updateData);
        setToast('Appointment updated successfully');
      } else {
        await create_appointment(form);
        setToast('Appointment scheduled successfully');
      }
      setModalOpen(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleStatusChange = async (appt: AppointmentResponse, newStatus: AppointmentUpdate['status']) => {
    setUpdatingStatus(appt.id);
    try {
      await update_appointment(appt.id, { status: newStatus });
      setToast('Status updated');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingStatus(null);
    }
  };
  const handleDelete = async (appt: AppointmentResponse) => {
    if (!window.confirm(`Delete appointment ${appt.appointment_number}?`)) return;
    try {
      await delete_appointment(appt.id);
      setToast('Appointment deleted');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const formatDateTime = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  };
  const columns: Column<AppointmentResponse>[] = [
    { key: 'appointment_number', header: 'Appt #' },
    { key: 'scheduled_at', header: 'Scheduled', render: (v) => formatDateTime(String(v)) },
    { key: 'patient_name', header: 'Patient' },
    { key: 'provider_name', header: 'Provider' },
    { key: 'appointment_type', header: 'Type', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'duration_minutes', header: 'Duration', render: (v) => `${v} min` },
    { key: 'status', header: 'Status', render: (_, row) => (
      <select className="inline-status-select" value={row.status} disabled={updatingStatus === row.id} onChange={(e) => handleStatusChange(row, e.target.value as AppointmentUpdate['status'])}>
        {APPOINTMENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointments</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Schedule Appointment</button>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.patient_id || ''} onChange={(e) => setFilters((f) => ({ ...f, patient_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Patients</option>
          {patients.map((p) => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name}</option>)}
        </select>
        <select className="filter-select" value={filters.provider_id || ''} onChange={(e) => setFilters((f) => ({ ...f, provider_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Providers</option>
          {providers.map((p) => <option key={p.id} value={p.id}>Dr. {p.last_name}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as AppointmentListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Status</option>
          {APPOINTMENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <input type="date" className="filter-input" value={filters.date_from || ''} onChange={(e) => setFilters((f) => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
        <input type="date" className="filter-input" value={filters.date_to || ''} onChange={(e) => setFilters((f) => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
      </div>
      {error && <div className="card" style={{ color: 'var(--danger)', marginBottom: '1rem' }}>{error}</div>}
      <div className="table-container">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable data={appointments} columns={columns} onView={(a) => navigate(`/appointments/${a.id}`)} onEdit={openEdit} onDelete={handleDelete} />
        )}
        {!loading && appointments.length > 0 && (
          <div className="pagination">
            <div className="pagination-info">Showing {appointments.length} of {total} appointments</div>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
              <span style={{ padding: '0 0.5rem' }}>Page {filters.page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editAppointment ? 'Edit Appointment' : 'Schedule Appointment'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Patient <span className="required">*</span></label>
                  <select className="form-select" value={form.patient_id} onChange={(e) => setForm({ ...form, patient_id: e.target.value })} disabled={!!editAppointment}>
                    <option value="">Select Patient</option>
                    {patients.map((p) => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Provider <span className="required">*</span></label>
                  <select className="form-select" value={form.provider_id} onChange={(e) => setForm({ ...form, provider_id: e.target.value })} disabled={!!editAppointment}>
                    <option value="">Select Provider</option>
                    {providers.map((p) => <option key={p.id} value={p.id}>Dr. {p.last_name} - {p.specialty}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Date & Time <span className="required">*</span></label>
                  <input type="datetime-local" className="form-input" value={form.scheduled_at} onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Duration (minutes) <span className="required">*</span></label>
                  <input type="number" min="15" max="240" className="form-input" value={form.duration_minutes} onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Appointment Type <span className="required">*</span></label>
                  <select className="form-select" value={form.appointment_type} onChange={(e) => setForm({ ...form, appointment_type: e.target.value as AppointmentCreate['appointment_type'] })}>
                    {APPOINTMENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Reason</label>
                  <input className="form-input" value={form.reason || ''} onChange={(e) => setForm({ ...form, reason: e.target.value || undefined })} />
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value || undefined })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}