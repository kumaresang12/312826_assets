import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { get_appointments, create_appointment, update_appointment, delete_appointment, get_patients, get_doctors } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { APPOINTMENT_STATUS_OPTIONS, APPOINTMENT_TYPE_OPTIONS } from '../types';
import type { AppointmentResponse, AppointmentCreate, AppointmentUpdate, AppointmentListParams, AppointmentStatus, AppointmentType, PatientResponse, DoctorResponse } from '../types';
function formatDate(date: string) {
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function formatTime(date: string) {
  return new Date(date).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}
function getStatusPill(status: AppointmentStatus) {
  const map: Record<AppointmentStatus, string> = { scheduled: 'pill-blue', confirmed: 'pill-cyan', checked_in: 'pill-purple', in_progress: 'pill-orange', completed: 'pill-green', cancelled: 'pill-gray', no_show: 'pill-red' };
  return map[status];
}
function getTypePill(type: AppointmentType) {
  const map: Record<AppointmentType, string> = { in_person: 'pill-blue', telehealth: 'pill-purple', home_visit: 'pill-teal' };
  return map[type];
}
export default function AppointmentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<AppointmentListParams>(() => {
    const f: AppointmentListParams = {};
    if (searchParams.get('date_from')) f.date_from = searchParams.get('date_from')!;
    if (searchParams.get('date_to')) f.date_to = searchParams.get('date_to')!;
    if (searchParams.get('status')) f.status = searchParams.get('status') as AppointmentStatus;
    return f;
  });
  const [showModal, setShowModal] = useState(false);
  const [editAppointment, setEditAppointment] = useState<AppointmentResponse | null>(null);
  const [form, setForm] = useState<AppointmentCreate>({ patient_id: '', doctor_id: '', appointment_datetime: '', appointment_type: 'in_person', reason_for_visit: '' });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [doctors, setDoctors] = useState<DoctorResponse[]>([]);
  useEffect(() => {
    const load = async () => {
      const [p, d] = await Promise.all([get_patients({ page_size: 100 }), get_doctors({ page_size: 100 })]);
      setPatients(p.items);
      setDoctors(d.items);
    };
    load();
  }, []);
  const loadData = async (params: AppointmentListParams) => {
    setLoading(true);
    try {
      const res = await get_appointments(params);
      setAppointments(res.items);
      setTotal(res.total);
      setPage(res.page);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_appointment(form);
      setShowModal(false);
      setForm({ patient_id: '', doctor_id: '', appointment_datetime: '', appointment_type: 'in_person', reason_for_visit: '' });
      loadData(filters);
      setToast('Appointment booked');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleUpdate = async () => {
    if (!editAppointment) return;
    setSubmitting(true);
    try {
      const data: AppointmentUpdate = { appointment_datetime: form.appointment_datetime, appointment_type: form.appointment_type, duration_minutes: form.duration_minutes, reason_for_visit: form.reason_for_visit, symptoms: form.symptoms, notes: form.notes };
      await update_appointment(editAppointment.id, data);
      setEditAppointment(null);
      loadData(filters);
      setToast('Appointment updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleCancel = async (id: string) => {
    if (!window.confirm('Cancel this appointment?')) return;
    try {
      await delete_appointment(id);
      loadData(filters);
      setToast('Appointment cancelled');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<AppointmentResponse>[] = [
    { key: 'appointment_datetime', header: 'Date/Time', render: v => `${formatDate(String(v))} ${formatTime(String(v))}` },
    { key: 'patient_name', header: 'Patient' },
    { key: 'doctor_name', header: 'Doctor' },
    { key: 'appointment_type', header: 'Type', render: v => <span className={`pill ${getTypePill(v as AppointmentType)}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'reason_for_visit', header: 'Reason' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${getStatusPill(v as AppointmentStatus)}`}>{String(v).replace('_', ' ')}</span> }
  ];
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointments</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Book Appointment</button>
      </div>
      <div className="card">
        <div className="filters">
          <select className="filter-select" value={filters.doctor_id || ''} onChange={e => setFilters(f => ({ ...f, doctor_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Doctors</option>
            {doctors.map(d => <option key={d.id} value={d.id}>{d.first_name} {d.last_name}</option>)}
          </select>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as AppointmentStatus || undefined, page: 1 }))}>
            <option value="">All Status</option>
            {APPOINTMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <select className="filter-select" value={filters.appointment_type || ''} onChange={e => setFilters(f => ({ ...f, appointment_type: e.target.value as AppointmentType || undefined, page: 1 }))}>
            <option value="">All Types</option>
            {APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
          <input className="filter-input" type="date" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} placeholder="From" />
          <input className="filter-input" type="date" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} placeholder="To" />
        </div>
        {loading ? <div className="loading">Loading...</div> : error ? <div className="error">{error}</div> : appointments.length === 0 ? <div className="empty">No appointments scheduled</div> : (
          <>
            <DataTable data={appointments} columns={columns} onRowClick={row => navigate(`/appointments/${row.id}`)} actions={row => (
              <div className="actions">
                <button className="icon-btn" onClick={() => { setEditAppointment(row); setForm({ patient_id: row.patient_id, doctor_id: row.doctor_id, appointment_datetime: row.appointment_datetime.slice(0, 16), appointment_type: row.appointment_type, duration_minutes: row.duration_minutes, reason_for_visit: row.reason_for_visit, symptoms: row.symptoms, notes: row.notes }); }}>✏️</button>
                <button className="icon-btn danger" onClick={() => handleCancel(row.id)}>❌</button>
              </div>
            )} />
            <div className="pagination">
              <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
              <span>Page {page} of {Math.ceil(total / 20)}</span>
              <button className="btn btn-sm btn-secondary" disabled={page * 20 >= total} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {(showModal || editAppointment) && (
        <div className="modal-overlay" onClick={() => { setShowModal(false); setEditAppointment(null); }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editAppointment ? 'Edit Appointment' : 'Book Appointment'}</h2>
              <button className="modal-close" onClick={() => { setShowModal(false); setEditAppointment(null); }}>&times;</button>
            </div>
            <div className="modal-body">
              {!editAppointment && (
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Patient <span className="required">*</span></label>
                    <select className="form-select" value={form.patient_id} onChange={e => setForm(f => ({ ...f, patient_id: e.target.value }))}>
                      <option value="">Select Patient</option>
                      {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Doctor <span className="required">*</span></label>
                    <select className="form-select" value={form.doctor_id} onChange={e => setForm(f => ({ ...f, doctor_id: e.target.value }))}>
                      <option value="">Select Doctor</option>
                      {doctors.map(d => <option key={d.id} value={d.id}>{d.first_name} {d.last_name} - {d.specialization}</option>)}
                    </select>
                  </div>
                </div>
              )}
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Date & Time <span className="required">*</span></label>
                  <input className="form-input" type="datetime-local" value={form.appointment_datetime} onChange={e => setForm(f => ({ ...f, appointment_datetime: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Type <span className="required">*</span></label>
                  <select className="form-select" value={form.appointment_type} onChange={e => setForm(f => ({ ...f, appointment_type: e.target.value as AppointmentType }))}>
                    {APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Duration (minutes)</label>
                <input className="form-input" type="number" value={form.duration_minutes || 30} onChange={e => setForm(f => ({ ...f, duration_minutes: parseInt(e.target.value) || 30 }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Reason for Visit <span className="required">*</span></label>
                <textarea className="form-textarea" value={form.reason_for_visit} onChange={e => setForm(f => ({ ...f, reason_for_visit: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Symptoms</label>
                <textarea className="form-textarea" value={form.symptoms || ''} onChange={e => setForm(f => ({ ...f, symptoms: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditAppointment(null); }}>Cancel</button>
              <button className="btn btn-primary" onClick={editAppointment ? handleUpdate : handleCreate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}