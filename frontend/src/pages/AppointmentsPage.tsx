import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_appointments, list_patients, list_doctors, create_appointment, update_appointment, delete_appointment } from '../api-client';
import { AppointmentResponse, AppointmentCreate, AppointmentUpdate, AppointmentListParams, PatientResponse, DoctorResponse, APPOINTMENT_STATUS_OPTIONS, AppointmentStatus } from '../types';

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function statusPillClass(s: AppointmentStatus): string {
  if (s === 'scheduled') return 'pill pill-blue';
  if (s === 'completed') return 'pill pill-green';
  if (s === 'cancelled') return 'pill pill-gray';
  return 'pill pill-red';
}

function getWeekDates(): { from: string; to: string } {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const start = new Date(now);
  start.setDate(now.getDate() - dayOfWeek);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return { from: start.toISOString().split('T')[0], to: end.toISOString().split('T')[0] };
}

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [doctors, setDoctors] = useState<DoctorResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const weekDates = getWeekDates();
  const [filters, setFilters] = useState<AppointmentListParams>({ page: 1, page_size: 20, date_from: weekDates.from, date_to: weekDates.to });
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editAppointment, setEditAppointment] = useState<AppointmentResponse | null>(null);
  const [form, setForm] = useState<AppointmentCreate>({ patient_id: '', doctor_id: '', appointment_date: '', appointment_time: '', reason: '' });
  const [submitting, setSubmitting] = useState(false);

  const loadData = async (params: AppointmentListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_appointments(params);
      setAppointments(res.items);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadDropdowns = async () => {
    try {
      const [pRes, dRes] = await Promise.all([list_patients({ page_size: 100 }), list_doctors({ page_size: 100 })]);
      setPatients(pRes.items);
      setDoctors(dRes.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadDropdowns();
  }, []);

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleFilterChange = (key: keyof AppointmentListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
  };

  const openCreate = () => {
    setEditAppointment(null);
    setForm({ patient_id: '', doctor_id: '', appointment_date: '', appointment_time: '', reason: '', duration_minutes: 30 });
    setModalOpen(true);
  };

  const openEdit = (a: AppointmentResponse) => {
    setEditAppointment(a);
    setForm({
      patient_id: a.patient_id,
      doctor_id: a.doctor_id,
      appointment_date: a.appointment_date,
      appointment_time: a.appointment_time,
      duration_minutes: a.duration_minutes,
      reason: a.reason,
      notes: a.notes,
      status: a.status,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editAppointment) {
        const updateData: AppointmentUpdate = {
          appointment_date: form.appointment_date,
          appointment_time: form.appointment_time,
          duration_minutes: form.duration_minutes,
          reason: form.reason,
          notes: form.notes,
          status: form.status,
        };
        await update_appointment(editAppointment.id, updateData);
        showToast('Appointment updated');
      } else {
        await create_appointment(form);
        showToast('Appointment created');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this appointment?')) return;
    try {
      await delete_appointment(id);
      showToast('Appointment deleted');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message);
    }
  };

  const handleStatusChange = async (id: string, status: AppointmentStatus) => {
    try {
      await update_appointment(id, { status });
      loadData(filters);
      showToast('Status updated');
    } catch (e) {
      showToast((e as Error).message);
    }
  };

  const activeDoctors = doctors.filter(d => d.status === 'active');

  const columns: Column<AppointmentResponse>[] = [
    { key: 'appointment_date', header: 'Date', render: (v) => formatDate(String(v)) },
    { key: 'appointment_time', header: 'Time' },
    { key: 'patient_name', header: 'Patient' },
    { key: 'doctor_name', header: 'Doctor' },
    { key: 'reason', header: 'Reason' },
    {
      key: 'status', header: 'Status', render: (v, row) => (
        <select className="inline-select" value={String(v)} onChange={e => handleStatusChange(row.id, e.target.value as AppointmentStatus)}>
          {APPOINTMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      )
    },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions">
          <button className="action-btn edit" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="action-btn delete" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointments</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Appointment</button>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Patient</label>
          <select className="filter-select" onChange={e => handleFilterChange('patient_id', e.target.value)}>
            <option value="">All</option>
            {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Doctor</label>
          <select className="filter-select" onChange={e => handleFilterChange('doctor_id', e.target.value)}>
            <option value="">All</option>
            {doctors.map(d => <option key={d.id} value={d.id}>{d.first_name} {d.last_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" onChange={e => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {APPOINTMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Date From</label>
          <input type="date" className="filter-input" value={filters.date_from || ''} onChange={e => handleFilterChange('date_from', e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input type="date" className="filter-input" value={filters.date_to || ''} onChange={e => handleFilterChange('date_to', e.target.value)} />
        </div>
      </div>
      <div className="card">
        <DataTable data={appointments} columns={columns} loading={loading} emptyMessage="No appointments found" />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="page-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
            {Array.from({ length: totalPages }, (_, i) => (
              <button key={i + 1} className={`page-btn ${filters.page === i + 1 ? 'active' : ''}`} onClick={() => setFilters(f => ({ ...f, page: i + 1 }))}>{i + 1}</button>
            ))}
            <button className="page-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editAppointment ? 'Edit Appointment' : 'New Appointment'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {!editAppointment && (
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label required">Patient</label>
                      <select className="form-select" value={form.patient_id} onChange={e => setForm(f => ({ ...f, patient_id: e.target.value }))} required>
                        <option value="">Select patient...</option>
                        {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label required">Doctor</label>
                      <select className="form-select" value={form.doctor_id} onChange={e => setForm(f => ({ ...f, doctor_id: e.target.value }))} required>
                        <option value="">Select doctor...</option>
                        {activeDoctors.map(d => <option key={d.id} value={d.id}>{d.first_name} {d.last_name}</option>)}
                      </select>
                    </div>
                  </div>
                )}
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Date</label>
                    <input type="date" className="form-input" value={form.appointment_date} onChange={e => setForm(f => ({ ...f, appointment_date: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Time</label>
                    <input type="time" className="form-input" value={form.appointment_time} onChange={e => setForm(f => ({ ...f, appointment_time: e.target.value }))} required />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Duration (minutes)</label>
                    <input type="number" className="form-input" min="15" max="180" value={form.duration_minutes || 30} onChange={e => setForm(f => ({ ...f, duration_minutes: parseInt(e.target.value) || 30 }))} />
                  </div>
                  {editAppointment && (
                    <div className="form-group">
                      <label className="form-label">Status</label>
                      <select className="form-select" value={form.status || 'scheduled'} onChange={e => setForm(f => ({ ...f, status: e.target.value as AppointmentStatus }))}>
                        {APPOINTMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                      </select>
                    </div>
                  )}
                </div>
                <div className="form-group">
                  <label className="form-label required">Reason</label>
                  <textarea className="form-textarea" value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}