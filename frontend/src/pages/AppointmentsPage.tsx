import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_appointments, create_appointment, update_appointment, delete_appointment, list_patients } from '../api-client';
import type { AppointmentResponse, AppointmentCreate, AppointmentUpdate, AppointmentListParams, AppointmentStatus, PatientResponse } from '../types';
import { APPOINTMENT_STATUS_OPTIONS, DEPARTMENT_OPTIONS, APPOINTMENT_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function AppointmentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<AppointmentListParams>({
    patient_id: searchParams.get('patient_id') || undefined,
    doctor_name: '',
    status: (searchParams.get('status') as AppointmentStatus) || undefined,
    date_from: searchParams.get('date_from') || '',
    date_to: searchParams.get('date_to') || '',
    page: 1,
    page_size: 20,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editAppt, setEditAppt] = useState<AppointmentResponse | null>(null);
  const [form, setForm] = useState<AppointmentCreate>({
    patient_id: '', doctor_name: '', department: 'general_medicine',
    appointment_datetime: '', duration_minutes: 30, appointment_type: 'consultation',
    reason: '', notes: '',
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [statusEditing, setStatusEditing] = useState<string | null>(null);

  const loadData = async (params: AppointmentListParams) => {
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
  };

  const loadPatients = async () => {
    try {
      const res = await list_patients({ page_size: 100 });
      setPatients(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { loadPatients(); }, []);

  const handleDoctorSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters((f) => ({ ...f, doctor_name: val, page: 1 }));
    }, 300));
  };

  const openCreate = () => {
    setEditAppt(null);
    setForm({
      patient_id: '', doctor_name: '', department: 'general_medicine',
      appointment_datetime: '', duration_minutes: 30, appointment_type: 'consultation',
      reason: '', notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (a: AppointmentResponse) => {
    setEditAppt(a);
    setForm({
      patient_id: a.patient_id, doctor_name: a.doctor_name, department: a.department,
      appointment_datetime: a.appointment_datetime.slice(0, 16), duration_minutes: a.duration_minutes,
      appointment_type: a.appointment_type, reason: a.reason || '', notes: a.notes || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editAppt) {
        const updated: AppointmentUpdate = {
          doctor_name: form.doctor_name, department: form.department,
          appointment_datetime: form.appointment_datetime, duration_minutes: form.duration_minutes,
          appointment_type: form.appointment_type, reason: form.reason || null, notes: form.notes || null,
        };
        await update_appointment(editAppt.id, updated);
        setToast('Appointment updated');
      } else {
        await create_appointment(form);
        setToast('Appointment booked');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this appointment?')) return;
    try {
      await delete_appointment(id);
      setToast('Appointment deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (id: string, newStatus: AppointmentStatus) => {
    setStatusEditing(id);
    try {
      await update_appointment(id, { status: newStatus });
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setStatusEditing(null);
    }
  };

  const formatDateTime = (d: string) => new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });

  const columns: Column<AppointmentResponse>[] = [
    { key: 'appointment_datetime', header: 'Date/Time', render: (v) => formatDateTime(v as string) },
    { key: 'patient_name', header: 'Patient' },
    { key: 'doctor_name', header: 'Doctor' },
    { key: 'department', header: 'Department', render: (v) => String(v).replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase()) },
    { key: 'appointment_type', header: 'Type', render: (v) => String(v).replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase()) },
    {
      key: 'status', header: 'Status', render: (v, row) => (
        <select className="inline-status-select" value={v as string} disabled={statusEditing === row.id}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => handleStatusChange(row.id, e.target.value as AppointmentStatus)}>
          {APPOINTMENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      )
    },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions" onClick={(e) => e.stopPropagation()}>
          <button className="icon-btn" onClick={() => navigate(`/appointments/${row.id}`)} title="View">👁️</button>
          <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h2>Appointments</h2>
        <button className="btn btn-primary" onClick={openCreate}>+ Book Appointment</button>
      </div>
      <div className="card">
        <div className="filters">
          <input type="text" className="filter-input" placeholder="Search by doctor..." onChange={(e) => handleDoctorSearch(e.target.value)} />
          <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value === '' ? undefined : (e.target.value as AppointmentStatus), page: 1 }))}>
            <option value="">All Status</option>
            {APPOINTMENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <input type="date" className="filter-input" value={filters.date_from || ''} onChange={(e) => setFilters((f) => ({ ...f, date_from: e.target.value, page: 1 }))} />
          <input type="date" className="filter-input" value={filters.date_to || ''} onChange={(e) => setFilters((f) => ({ ...f, date_to: e.target.value, page: 1 }))} />
        </div>
        <DataTable data={appointments} columns={columns} loading={loading} onRowClick={(row) => navigate(`/appointments/${row.id}`)} emptyMessage="No appointments found" />
        <div className="pagination">
          <div className="pagination-info">Showing {appointments.length} of {total} appointments</div>
          <div className="pagination-btns">
            <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
            <span style={{ padding: '0 0.5rem' }}>Page {page} of {totalPages}</span>
            <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editAppt ? 'Edit Appointment' : 'Book Appointment'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              {!editAppt && (
                <div className="form-group">
                  <label>Patient <span className="required">*</span></label>
                  <select value={form.patient_id} onChange={(e) => setForm({ ...form, patient_id: e.target.value })} required>
                    <option value="">Select Patient</option>
                    {patients.map((p) => <option key={p.id} value={p.id}>{p.first_name} {p.last_name} ({p.mrn})</option>)}
                  </select>
                </div>
              )}
              <div className="form-row">
                <div className="form-group">
                  <label>Doctor <span className="required">*</span></label>
                  <input type="text" value={form.doctor_name} onChange={(e) => setForm({ ...form, doctor_name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label>Department <span className="required">*</span></label>
                  <select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value as typeof form.department })}>
                    {DEPARTMENT_OPTIONS.map((d) => <option key={d} value={d}>{d.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase())}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Date & Time <span className="required">*</span></label>
                  <input type="datetime-local" value={form.appointment_datetime} onChange={(e) => setForm({ ...form, appointment_datetime: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label>Duration (minutes) <span className="required">*</span></label>
                  <select value={form.duration_minutes} onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })}>
                    {[15, 30, 45, 60, 90, 120].map((d) => <option key={d} value={d}>{d} min</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Type <span className="required">*</span></label>
                <select value={form.appointment_type} onChange={(e) => setForm({ ...form, appointment_type: e.target.value as typeof form.appointment_type })}>
                  {APPOINTMENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase())}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Reason</label>
                <input type="text" value={form.reason || ''} onChange={(e) => setForm({ ...form, reason: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label>Notes</label>
                <textarea value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}