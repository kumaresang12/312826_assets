import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { list_appointments, get_appointment, create_appointment, update_appointment, delete_appointment, list_patients, list_doctors, create_medical_record } from '../api-client';
import type { AppointmentResponse, AppointmentCreate, AppointmentUpdate, AppointmentListParams, AppointmentStatus, PatientResponse, DoctorResponse, MedicalRecordCreate, RecordType } from '../types';
import { APPOINTMENT_STATUS_OPTIONS, RECORD_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function AppointmentsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [selectedAppointment, setSelectedAppointment] = useState<AppointmentResponse | null>(null);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [doctors, setDoctors] = useState<DoctorResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<AppointmentListParams>({
    patient_id: undefined,
    doctor_id: undefined,
    status: (searchParams.get('status') as AppointmentStatus) || undefined,
    date_from: searchParams.get('date_from') || undefined,
    date_to: searchParams.get('date_to') || undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [showRecordModal, setShowRecordModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState<AppointmentCreate>({
    patient_id: '', doctor_id: '', appointment_date: '', appointment_time: '', duration_minutes: 30, reason: ''
  });
  const [editForm, setEditForm] = useState<AppointmentUpdate>({});
  const [recordForm, setRecordForm] = useState<MedicalRecordCreate>({
    patient_id: '', doctor_id: '', record_type: 'consultation', record_date: '', diagnosis: ''
  });
  const [toast, setToast] = useState<string | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);

  const loadAppointments = async (params: AppointmentListParams) => {
    setLoading(true);
    try {
      const data = await list_appointments(params);
      setAppointments(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadRefs = async () => {
    try {
      const [p, d] = await Promise.all([list_patients({ page_size: 100 }), list_doctors({ page_size: 100 })]);
      setPatients(p.items);
      setDoctors(d.items);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  useEffect(() => {
    loadAppointments(filters);
    loadRefs();
  }, [filters]);

  useEffect(() => {
    if (id) {
      const load = async () => {
        try {
          const a = await get_appointment(id);
          setSelectedAppointment(a);
          setShowDetail(true);
        } catch (e) {
          setToast((e as Error).message);
          navigate('/appointments');
        }
      };
      load();
    }
  }, [id, navigate]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleCreate = async () => {
    try {
      await create_appointment(form);
      setShowModal(false);
      setForm({ patient_id: '', doctor_id: '', appointment_date: '', appointment_time: '', duration_minutes: 30, reason: '' });
      setToast('Appointment scheduled successfully');
      loadAppointments(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEdit = async () => {
    if (!selectedAppointment) return;
    try {
      const updated = await update_appointment(selectedAppointment.id, editForm);
      setSelectedAppointment(updated);
      setEditMode(false);
      setToast('Appointment updated successfully');
      loadAppointments(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (apt: AppointmentResponse) => {
    if (!window.confirm(`Delete appointment ${apt.appointment_number}?`)) return;
    try {
      await delete_appointment(apt.id);
      setToast('Appointment deleted');
      loadAppointments(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (apt: AppointmentResponse, status: AppointmentStatus) => {
    try {
      await update_appointment(apt.id, { status });
      setStatusDropdown(null);
      loadAppointments(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleCreateRecord = async () => {
    try {
      await create_medical_record(recordForm);
      setShowRecordModal(false);
      setToast('Medical record created');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEdit = (a: AppointmentResponse) => {
    setSelectedAppointment(a);
    setEditForm({
      appointment_date: a.appointment_date, appointment_time: a.appointment_time,
      duration_minutes: a.duration_minutes, reason: a.reason, notes: a.notes, status: a.status
    });
    setEditMode(true);
    setShowDetail(true);
  };

  const openRecordModal = (a: AppointmentResponse) => {
    setRecordForm({
      patient_id: a.patient_id, doctor_id: a.doctor_id, appointment_id: a.id,
      record_type: 'consultation', record_date: new Date().toISOString().split('T')[0], diagnosis: ''
    });
    setShowRecordModal(true);
  };

  const columns: Column<AppointmentResponse>[] = [
    { key: 'appointment_number', header: 'ID' },
    { key: 'patient_name', header: 'Patient' },
    { key: 'doctor_name', header: 'Doctor', render: v => `Dr. ${v}` },
    { key: 'appointment_date', header: 'Date' },
    { key: 'appointment_time', header: 'Time' },
    { key: 'duration_minutes', header: 'Duration', render: v => `${v} min` },
    {
      key: 'status', header: 'Status',
      render: (_, row) => (
        <div style={{ position: 'relative' }}>
          <span className={`pill pill-${row.status}`} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}>
            {row.status.replace('_', ' ')}
          </span>
          {statusDropdown === row.id && (
            <div className="pill-dropdown">
              {APPOINTMENT_STATUS_OPTIONS.map(s => (
                <div key={s} className="pill-option" onClick={() => handleStatusChange(row, s)}>{s.replace('_', ' ')}</div>
              ))}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'id', header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => navigate(`/appointments/${row.id}`)} title="View">👁️</button>
          <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];

  if (showDetail && selectedAppointment) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Appointment Details</h1>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-secondary" onClick={() => { setShowDetail(false); setEditMode(false); navigate('/appointments'); }}>← Back</button>
            <button className="btn btn-primary" onClick={() => setEditMode(true)}>Edit</button>
            <button className="btn btn-primary" onClick={() => openRecordModal(selectedAppointment)}>Create Medical Record</button>
          </div>
        </div>
        {editMode ? (
          <div className="card">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label required">Date</label>
                <input type="date" className="form-input" value={editForm.appointment_date || ''} onChange={e => setEditForm({ ...editForm, appointment_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Time</label>
                <input type="time" className="form-input" value={editForm.appointment_time || ''} onChange={e => setEditForm({ ...editForm, appointment_time: e.target.value })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label required">Duration (minutes)</label>
                <input type="number" className="form-input" value={editForm.duration_minutes || ''} onChange={e => setEditForm({ ...editForm, duration_minutes: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as AppointmentStatus })}>
                  {APPOINTMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label required">Reason</label>
              <textarea className="form-textarea" value={editForm.reason || ''} onChange={e => setEditForm({ ...editForm, reason: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm({ ...editForm, notes: e.target.value })} />
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
              <button className="btn btn-primary" onClick={handleEdit}>Save Changes</button>
              <button className="btn btn-secondary" onClick={() => setEditMode(false)}>Cancel</button>
            </div>
          </div>
        ) : (
          <div className="card">
            <div className="detail-grid">
              <div className="detail-item"><div className="detail-label">Appointment Number</div><div className="detail-value">{selectedAppointment.appointment_number}</div></div>
              <div className="detail-item"><div className="detail-label">Patient</div><div className="detail-value">{selectedAppointment.patient_name}</div></div>
              <div className="detail-item"><div className="detail-label">Doctor</div><div className="detail-value">Dr. {selectedAppointment.doctor_name}</div></div>
              <div className="detail-item"><div className="detail-label">Date</div><div className="detail-value">{selectedAppointment.appointment_date}</div></div>
              <div className="detail-item"><div className="detail-label">Time</div><div className="detail-value">{selectedAppointment.appointment_time}</div></div>
              <div className="detail-item"><div className="detail-label">Duration</div><div className="detail-value">{selectedAppointment.duration_minutes} minutes</div></div>
              <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${selectedAppointment.status}`}>{selectedAppointment.status.replace('_', ' ')}</span></div></div>
              <div className="detail-item"><div className="detail-label">Reason</div><div className="detail-value">{selectedAppointment.reason}</div></div>
              <div className="detail-item"><div className="detail-label">Notes</div><div className="detail-value">{selectedAppointment.notes || '-'}</div></div>
              <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(selectedAppointment.created_at).toLocaleString()}</div></div>
              <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(selectedAppointment.updated_at).toLocaleString()}</div></div>
            </div>
          </div>
        )}
        {showRecordModal && (
          <div className="modal-overlay" onClick={() => setShowRecordModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">Create Medical Record</h2>
                <button className="modal-close" onClick={() => setShowRecordModal(false)}>&times;</button>
              </div>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Record Type</label>
                    <select className="form-select" value={recordForm.record_type} onChange={e => setRecordForm({ ...recordForm, record_type: e.target.value as RecordType })}>
                      {RECORD_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Record Date</label>
                    <input type="date" className="form-input" value={recordForm.record_date} onChange={e => setRecordForm({ ...recordForm, record_date: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label required">Diagnosis</label>
                  <textarea className="form-textarea" value={recordForm.diagnosis} onChange={e => setRecordForm({ ...recordForm, diagnosis: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Symptoms</label>
                  <textarea className="form-textarea" value={recordForm.symptoms || ''} onChange={e => setRecordForm({ ...recordForm, symptoms: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Treatment</label>
                  <textarea className="form-textarea" value={recordForm.treatment || ''} onChange={e => setRecordForm({ ...recordForm, treatment: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Prescription</label>
                  <textarea className="form-textarea" value={recordForm.prescription || ''} onChange={e => setRecordForm({ ...recordForm, prescription: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={recordForm.notes || ''} onChange={e => setRecordForm({ ...recordForm, notes: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowRecordModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleCreateRecord}>Create Record</button>
              </div>
            </div>
          </div>
        )}
        {toast && <div className="toast">{toast}</div>}
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointments</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Schedule Appointment</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Patient</label>
          <select className="filter-select" value={filters.patient_id || ''} onChange={e => setFilters({ ...filters, patient_id: e.target.value || undefined, page: 1 })}>
            <option value="">All Patients</option>
            {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Doctor</label>
          <select className="filter-select" value={filters.doctor_id || ''} onChange={e => setFilters({ ...filters, doctor_id: e.target.value || undefined, page: 1 })}>
            <option value="">All Doctors</option>
            {doctors.map(d => <option key={d.id} value={d.id}>Dr. {d.first_name} {d.last_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: (e.target.value || undefined) as AppointmentStatus | undefined, page: 1 })}>
            <option value="">All</option>
            {APPOINTMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From Date</label>
          <input type="date" className="filter-input" value={filters.date_from || ''} onChange={e => setFilters({ ...filters, date_from: e.target.value || undefined, page: 1 })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To Date</label>
          <input type="date" className="filter-input" value={filters.date_to || ''} onChange={e => setFilters({ ...filters, date_to: e.target.value || undefined, page: 1 })} />
        </div>
      </div>
      <DataTable data={appointments} columns={columns} loading={loading} emptyMessage="No appointments found. Schedule your first appointment!" />
      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">Showing {appointments.length} of {total} appointments</div>
          <div className="pagination-controls">
            <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
            <span style={{ padding: '0 1rem' }}>Page {page} of {totalPages}</span>
            <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Schedule New Appointment</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Patient</label>
                  <select className="form-select" value={form.patient_id} onChange={e => setForm({ ...form, patient_id: e.target.value })}>
                    <option value="">Select patient...</option>
                    {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Doctor</label>
                  <select className="form-select" value={form.doctor_id} onChange={e => setForm({ ...form, doctor_id: e.target.value })}>
                    <option value="">Select doctor...</option>
                    {doctors.map(d => <option key={d.id} value={d.id}>Dr. {d.first_name} {d.last_name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Date</label>
                  <input type="date" className="form-input" value={form.appointment_date} onChange={e => setForm({ ...form, appointment_date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Time</label>
                  <input type="time" className="form-input" value={form.appointment_time} onChange={e => setForm({ ...form, appointment_time: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Duration (minutes)</label>
                <input type="number" className="form-input" value={form.duration_minutes} onChange={e => setForm({ ...form, duration_minutes: Number(e.target.value) })} min={15} max={120} />
              </div>
              <div className="form-group">
                <label className="form-label required">Reason</label>
                <textarea className="form-textarea" value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Schedule Appointment</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}