import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_appointments, create_appointment, update_appointment, delete_appointment, update_appointment_status, list_patients, list_doctors } from '../api-client';
import type { Appointment, AppointmentCreate, AppointmentUpdate, AppointmentListParams, AppointmentType, AppointmentStatus, Patient, Doctor } from '../types';
import { APPOINTMENT_TYPE_OPTIONS, APPOINTMENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function AppointmentsPage() {
  const [searchParams] = useSearchParams();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<AppointmentListParams>({
    page: 1, page_size: 20,
    date_from: searchParams.get('date_from') || undefined,
    date_to: searchParams.get('date_to') || undefined,
  });
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editAppt, setEditAppt] = useState<Appointment | null>(null);
  const [form, setForm] = useState<AppointmentCreate>({
    patient_id: '', doctor_id: '', scheduled_at: '', duration_minutes: 30,
    appointment_type: 'consultation', reason: '', notes: null,
  });
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const loadData = useCallback(async (params: AppointmentListParams) => {
    setLoading(true);
    try {
      const res = await list_appointments(params);
      setAppointments(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    const loadLists = async () => {
      try {
        const [p, d] = await Promise.all([list_patients({ page_size: 100 }), list_doctors({ page_size: 100 })]);
        setPatients(p.items);
        setDoctors(d.items);
      } catch (e) {
        setToast((e as Error).message);
      }
    };
    loadLists();
  }, []);
  useEffect(() => { loadData(filters); }, [filters, loadData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleFilterChange = (key: keyof AppointmentListParams, value: string) => {
    setFilters((f) => ({ ...f, [key]: value || undefined, page: 1 }));
  };
  const openCreate = () => {
    setEditAppt(null);
    setForm({
      patient_id: patients[0]?.id || '', doctor_id: doctors[0]?.id || '', scheduled_at: '',
      duration_minutes: 30, appointment_type: 'consultation', reason: '', notes: null,
    });
    setModalOpen(true);
  };
  const openEdit = (a: Appointment) => {
    setEditAppt(a);
    setForm({
      patient_id: a.patient_id, doctor_id: a.doctor_id, scheduled_at: a.scheduled_at.slice(0, 16),
      duration_minutes: a.duration_minutes, appointment_type: a.appointment_type, reason: a.reason, notes: a.notes,
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    try {
      if (editAppt) {
        const data: AppointmentUpdate = { ...form, status: (document.getElementById('appt-status-select') as HTMLSelectElement)?.value as AppointmentStatus };
        await update_appointment(editAppt.id, data);
        setToast('Appointment updated');
      } else {
        await create_appointment(form);
        setToast('Appointment scheduled');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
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
  const handleStatusChange = async (id: string, status: AppointmentStatus) => {
    try {
      await update_appointment_status(id, status);
      setToast('Status updated');
      setStatusDropdown(null);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const formatDateTime = (dt: string) => new Date(dt).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  const formatType = (t: string) => t.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  const getStatusPill = (s: string, id: string) => {
    const c: Record<string, string> = {
      scheduled: 'pill-blue', confirmed: 'pill-cyan', in_progress: 'pill-yellow',
      completed: 'pill-green', cancelled: 'pill-red', no_show: 'pill-orange',
    };
    return (
      <div className="status-dropdown">
        <span className={`pill ${c[s] || 'pill-gray'}`} style={{ cursor: 'pointer' }} onClick={() => setStatusDropdown(statusDropdown === id ? null : id)}>
          {s.replace(/_/g, ' ')}
        </span>
        {statusDropdown === id && (
          <div className="status-dropdown-menu">
            {APPOINTMENT_STATUS_OPTIONS.map((st) => (
              <div key={st} className="status-dropdown-item" onClick={() => handleStatusChange(id, st)}>{st.replace(/_/g, ' ')}</div>
            ))}
          </div>
        )}
      </div>
    );
  };
  const columns: Column<Appointment>[] = [
    { key: 'appointment_number', header: 'Appt #' },
    { key: 'scheduled_at', header: 'Scheduled', render: (v) => formatDateTime(v as string) },
    { key: 'patient_name', header: 'Patient' },
    { key: 'doctor_name', header: 'Doctor' },
    { key: 'appointment_type', header: 'Type', render: (v) => formatType(v as string) },
    { key: 'duration_minutes', header: 'Duration', render: (v) => `${v} min` },
    { key: 'status', header: 'Status', render: (v, row) => getStatusPill(v as string, row.id) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointments</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Schedule Appointment</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Patient</label>
          <select className="filter-select" onChange={(e) => handleFilterChange('patient_id', e.target.value)}>
            <option value="">All Patients</option>
            {patients.map((p) => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Doctor</label>
          <select className="filter-select" onChange={(e) => handleFilterChange('doctor_id', e.target.value)}>
            <option value="">All Doctors</option>
            {doctors.map((d) => <option key={d.id} value={d.id}>Dr. {d.first_name} {d.last_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select className="filter-select" onChange={(e) => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {APPOINTMENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Type</label>
          <select className="filter-select" onChange={(e) => handleFilterChange('appointment_type', e.target.value)}>
            <option value="">All</option>
            {APPOINTMENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{formatType(t)}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>From</label>
          <input type="date" className="filter-input" value={filters.date_from || ''} onChange={(e) => handleFilterChange('date_from', e.target.value)} />
        </div>
        <div className="filter-group">
          <label>To</label>
          <input type="date" className="filter-input" value={filters.date_to || ''} onChange={(e) => handleFilterChange('date_to', e.target.value)} />
        </div>
      </div>
      <DataTable<Appointment> data={appointments} columns={columns} loading={loading} emptyMessage="No appointments found" />
      <div className="pagination">
        <div className="pagination-info">Showing {appointments.length} of {total} appointments</div>
        <div className="pagination-buttons">
          <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
          <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editAppt ? 'Edit Appointment' : 'Schedule Appointment'}</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label>Patient <span className="required">*</span></label>
                  <select className="form-select" value={form.patient_id} onChange={(e) => setForm({ ...form, patient_id: e.target.value })}>
                    <option value="">Select patient</option>
                    {patients.map((p) => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Doctor <span className="required">*</span></label>
                  <select className="form-select" value={form.doctor_id} onChange={(e) => setForm({ ...form, doctor_id: e.target.value })}>
                    <option value="">Select doctor</option>
                    {doctors.map((d) => <option key={d.id} value={d.id}>Dr. {d.first_name} {d.last_name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Date & Time <span className="required">*</span></label>
                  <input type="datetime-local" className="form-input" value={form.scheduled_at} onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Duration (min) <span className="required">*</span></label>
                  <input type="number" min="15" max="240" className="form-input" value={form.duration_minutes} onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label>Type <span className="required">*</span></label>
                  <select className="form-select" value={form.appointment_type} onChange={(e) => setForm({ ...form, appointment_type: e.target.value as AppointmentType })}>
                    {APPOINTMENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{formatType(t)}</option>)}
                  </select>
                </div>
                {editAppt && (
                  <div className="form-group">
                    <label>Status</label>
                    <select id="appt-status-select" className="form-select" defaultValue={editAppt.status}>
                      {APPOINTMENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                    </select>
                  </div>
                )}
                <div className="form-group full-width">
                  <label>Reason <span className="required">*</span></label>
                  <textarea className="form-textarea" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
                </div>
                <div className="form-group full-width">
                  <label>Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value || null })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editAppt ? 'Update' : 'Schedule'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}