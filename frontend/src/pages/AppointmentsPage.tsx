import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_appointments, create_appointment, update_appointment, delete_appointment, list_doctors, list_patients, get_doctor_availability } from '../api-client';
import type { AppointmentResponse, AppointmentCreate, AppointmentUpdate, AppointmentListParams, DoctorResponse, PatientResponse, AvailabilitySlot } from '../types';
import { APPOINTMENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const formatDateTime = (d: string) => new Date(d).toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const getStatusPillClass = (status: string) => {
  switch (status) {
    case 'scheduled': return 'pill pill-blue';
    case 'confirmed': return 'pill pill-green';
    case 'completed': return 'pill pill-gray';
    case 'cancelled': return 'pill pill-red';
    case 'no_show': return 'pill pill-orange';
    default: return 'pill pill-gray';
  }
};
export default function AppointmentsPage() {
  const [searchParams] = useSearchParams();
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [doctors, setDoctors] = useState<DoctorResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AppointmentListParams>({ date_from: searchParams.get('date_from') || undefined, date_to: searchParams.get('date_to') || undefined });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editAppointment, setEditAppointment] = useState<AppointmentResponse | null>(null);
  const [form, setForm] = useState<AppointmentCreate>({ patient_id: '', doctor_id: '', appointment_datetime: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [availabilitySlots, setAvailabilitySlots] = useState<AvailabilitySlot[]>([]);
  const [checkingAvailability, setCheckingAvailability] = useState(false);
  const loadAppointments = async (params: AppointmentListParams) => {
    setLoading(true);
    try {
      const res = await list_appointments({ ...params, page, page_size: 20 });
      setAppointments(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const loadDoctorsAndPatients = async () => {
    try {
      const [docRes, patRes] = await Promise.all([
        list_doctors({ page_size: 100, status: 'active' }),
        list_patients({ page_size: 100 })
      ]);
      setDoctors(docRes.items);
      setPatients(patRes.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  useEffect(() => { loadDoctorsAndPatients(); }, []);
  useEffect(() => { loadAppointments(filters); }, [filters, page]);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openCreate = () => {
    setEditAppointment(null);
    setForm({ patient_id: '', doctor_id: '', appointment_datetime: '', reason: null, notes: null });
    setAvailabilitySlots([]);
    setModalOpen(true);
  };
  const openEdit = (a: AppointmentResponse) => {
    setEditAppointment(a);
    setForm({ patient_id: a.patient_id, doctor_id: a.doctor_id, appointment_datetime: a.appointment_datetime.slice(0, 16), reason: a.reason, notes: a.notes });
    setAvailabilitySlots([]);
    setModalOpen(true);
  };
  const handleDelete = async (a: AppointmentResponse) => {
    if (!window.confirm(`Delete appointment ${a.appointment_number}?`)) return;
    try {
      await delete_appointment(a.id);
      showToast('Appointment deleted', 'success');
      loadAppointments(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editAppointment) {
        const updateData: AppointmentUpdate = { appointment_datetime: form.appointment_datetime, reason: form.reason, notes: form.notes };
        await update_appointment(editAppointment.id, updateData);
        showToast('Appointment updated', 'success');
      } else {
        await create_appointment(form);
        showToast('Appointment booked', 'success');
      }
      setModalOpen(false);
      loadAppointments(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleStatusChange = async (appt: AppointmentResponse, newStatus: string) => {
    try {
      await update_appointment(appt.id, { status: newStatus as AppointmentUpdate['status'] });
      showToast('Status updated', 'success');
      loadAppointments(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
    setStatusDropdown(null);
  };
  const checkAvailability = async () => {
    if (!form.doctor_id) return;
    setCheckingAvailability(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const res = await get_doctor_availability(form.doctor_id, today, nextWeek);
      setAvailabilitySlots(res.slots);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setCheckingAvailability(false);
    }
  };
  const selectSlot = (slot: AvailabilitySlot) => {
    if (!slot.is_available) return;
    const dt = `${slot.date}T${slot.start_time}`;
    setForm({ ...form, appointment_datetime: dt });
  };
  const columns: Column<AppointmentResponse>[] = [
    { key: 'appointment_number', header: 'Appt #' },
    { key: 'patient_name', header: 'Patient' },
    { key: 'doctor_name', header: 'Doctor' },
    { key: 'appointment_datetime', header: 'Date & Time', render: (v) => formatDateTime(String(v)) },
    { key: 'status', header: 'Status', render: (v, row) => (
      <div style={{ position: 'relative' }}>
        <span className={`${getStatusPillClass(String(v))} pill-clickable`} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}>
          {String(v).replace('_', ' ')}
        </span>
        {statusDropdown === row.id && (
          <div className="status-dropdown">
            {APPOINTMENT_STATUS_OPTIONS.map((s) => (
              <div key={s} className="status-dropdown-item" onClick={() => handleStatusChange(row, s)}>{s.replace('_', ' ')}</div>
            ))}
          </div>
        )}
      </div>
    )},
    { key: 'reason', header: 'Reason', render: (v) => v || '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointments</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Book Appointment</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Doctor</label>
          <select className="select" value={filters.doctor_id || ''} onChange={(e) => { setPage(1); setFilters({ ...filters, doctor_id: e.target.value || undefined }); }}>
            <option value="">All Doctors</option>
            {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Patient</label>
          <select className="select" value={filters.patient_id || ''} onChange={(e) => { setPage(1); setFilters({ ...filters, patient_id: e.target.value || undefined }); }}>
            <option value="">All Patients</option>
            {patients.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={(e) => { setPage(1); setFilters({ ...filters, status: e.target.value || undefined }); }}>
            <option value="">All Statuses</option>
            {APPOINTMENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From</label>
          <input className="input input-sm" type="date" value={filters.date_from || ''} onChange={(e) => { setPage(1); setFilters({ ...filters, date_from: e.target.value || undefined }); }} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To</label>
          <input className="input input-sm" type="date" value={filters.date_to || ''} onChange={(e) => { setPage(1); setFilters({ ...filters, date_to: e.target.value || undefined }); }} />
        </div>
      </div>
      <div className="card">
        <DataTable data={appointments} columns={columns} loading={loading} onEdit={openEdit} onDelete={handleDelete} emptyMessage="No appointments found. Click '+Book Appointment' to schedule one." />
        {totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Showing {appointments.length} of {total} appointments</div>
            <div className="pagination-buttons">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editAppointment ? 'Edit Appointment' : 'Book Appointment'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {!editAppointment && (
                  <>
                    <div className="form-group">
                      <label className="form-label">Patient <span className="required">*</span></label>
                      <select className="form-select" required value={form.patient_id} onChange={(e) => setForm({ ...form, patient_id: e.target.value })}>
                        <option value="">Select patient</option>
                        {patients.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Doctor <span className="required">*</span></label>
                      <select className="form-select" required value={form.doctor_id} onChange={(e) => setForm({ ...form, doctor_id: e.target.value })}>
                        <option value="">Select doctor</option>
                        {doctors.map((d) => <option key={d.id} value={d.id}>{d.name} ({d.specialty.replace(/_/g, ' ')})</option>)}
                      </select>
                    </div>
                    {form.doctor_id && (
                      <div className="form-group">
                        <button type="button" className="btn btn-secondary btn-sm" onClick={checkAvailability} disabled={checkingAvailability}>
                          {checkingAvailability ? 'Checking...' : 'Check Availability'}
                        </button>
                        {availabilitySlots.length > 0 && (
                          <div className="availability-grid">
                            {availabilitySlots.slice(0, 12).map((slot, idx) => (
                              <div key={idx} className={`slot ${slot.is_available ? 'available' : 'unavailable'}`} onClick={() => selectSlot(slot)}>
                                <div className="slot-date">{slot.date}</div>
                                <div className="slot-time">{slot.start_time} - {slot.end_time}</div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
                <div className="form-group">
                  <label className="form-label">Appointment Date & Time <span className="required">*</span></label>
                  <input className="form-input" type="datetime-local" required value={form.appointment_datetime} onChange={(e) => setForm({ ...form, appointment_datetime: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Reason</label>
                  <textarea className="form-textarea" value={form.reason || ''} onChange={(e) => setForm({ ...form, reason: e.target.value || null })} placeholder="Reason for visit" />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value || null })} placeholder="Additional notes" />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : editAppointment ? 'Update' : 'Book'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}