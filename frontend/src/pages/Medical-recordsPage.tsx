import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_medical_records, create_medical_record, update_medical_record, delete_medical_record, list_patients, list_providers, list_appointments } from '../api-client';
import type { MedicalRecordResponse, MedicalRecordCreate, MedicalRecordUpdate, MedicalRecordListParams, PatientResponse, ProviderResponse, AppointmentResponse } from '../types';
import { RECORD_TYPE_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function MedicalRecordsPage() {
  const navigate = useNavigate();
  const [records, setRecords] = useState<MedicalRecordResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [providers, setProviders] = useState<ProviderResponse[]>([]);
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<MedicalRecordListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<MedicalRecordResponse | null>(null);
  const [form, setForm] = useState<MedicalRecordCreate>({ patient_id: '', provider_id: '', record_type: 'consultation', record_date: '' });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [patientsRes, providersRes, appointmentsRes] = await Promise.all([
          list_patients({ page_size: 100 }),
          list_providers({ page_size: 100 }),
          list_appointments({ page_size: 100 }),
        ]);
        setPatients(patientsRes.items);
        setProviders(providersRes.items);
        setAppointments(appointmentsRes.items);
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
      const res = await list_medical_records(filters);
      setRecords(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const openCreate = () => {
    setEditRecord(null);
    setForm({ patient_id: '', provider_id: '', record_type: 'consultation', record_date: new Date().toISOString().split('T')[0] });
    setModalOpen(true);
  };
  const openEdit = (record: MedicalRecordResponse) => {
    setEditRecord(record);
    setForm({
      patient_id: record.patient_id,
      provider_id: record.provider_id,
      appointment_id: record.appointment_id || undefined,
      record_type: record.record_type,
      record_date: record.record_date,
      chief_complaint: record.chief_complaint || undefined,
      diagnosis: record.diagnosis || undefined,
      treatment_plan: record.treatment_plan || undefined,
      medications: record.medications || undefined,
      vital_signs: record.vital_signs || undefined,
      lab_results: record.lab_results || undefined,
      notes: record.notes || undefined,
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editRecord) {
        const updateData: MedicalRecordUpdate = {
          record_type: form.record_type,
          record_date: form.record_date,
          chief_complaint: form.chief_complaint,
          diagnosis: form.diagnosis,
          treatment_plan: form.treatment_plan,
          medications: form.medications,
          vital_signs: form.vital_signs,
          lab_results: form.lab_results,
          notes: form.notes,
        };
        await update_medical_record(editRecord.id, updateData);
        setToast('Record updated successfully');
      } else {
        await create_medical_record(form);
        setToast('Record created successfully');
      }
      setModalOpen(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (record: MedicalRecordResponse) => {
    if (!window.confirm(`Delete record ${record.record_number}?`)) return;
    try {
      await delete_medical_record(record.id);
      setToast('Record deleted');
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
  const columns: Column<MedicalRecordResponse>[] = [
    { key: 'record_number', header: 'Record #' },
    { key: 'record_date', header: 'Date' },
    { key: 'patient_name', header: 'Patient' },
    { key: 'provider_name', header: 'Provider' },
    { key: 'record_type', header: 'Type', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'diagnosis', header: 'Diagnosis', render: (v) => String(v || '-').slice(0, 50) + (String(v || '').length > 50 ? '...' : '') },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Medical Records</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Record</button>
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
        <select className="filter-select" value={filters.record_type || ''} onChange={(e) => setFilters((f) => ({ ...f, record_type: e.target.value as MedicalRecordListParams['record_type'] || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {RECORD_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <input type="date" className="filter-input" value={filters.date_from || ''} onChange={(e) => setFilters((f) => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
        <input type="date" className="filter-input" value={filters.date_to || ''} onChange={(e) => setFilters((f) => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
      </div>
      {error && <div className="card" style={{ color: 'var(--danger)', marginBottom: '1rem' }}>{error}</div>}
      <div className="table-container">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable data={records} columns={columns} onView={(r) => navigate(`/medical-records/${r.id}`)} onEdit={openEdit} onDelete={handleDelete} />
        )}
        {!loading && records.length > 0 && (
          <div className="pagination">
            <div className="pagination-info">Showing {records.length} of {total} records</div>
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
              <h2 className="modal-title">{editRecord ? 'Edit Record' : 'Add Medical Record'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Patient <span className="required">*</span></label>
                  <select className="form-select" value={form.patient_id} onChange={(e) => setForm({ ...form, patient_id: e.target.value })} disabled={!!editRecord}>
                    <option value="">Select Patient</option>
                    {patients.map((p) => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Provider <span className="required">*</span></label>
                  <select className="form-select" value={form.provider_id} onChange={(e) => setForm({ ...form, provider_id: e.target.value })} disabled={!!editRecord}>
                    <option value="">Select Provider</option>
                    {providers.map((p) => <option key={p.id} value={p.id}>Dr. {p.last_name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Record Type <span className="required">*</span></label>
                  <select className="form-select" value={form.record_type} onChange={(e) => setForm({ ...form, record_type: e.target.value as MedicalRecordCreate['record_type'] })}>
                    {RECORD_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Record Date <span className="required">*</span></label>
                  <input type="date" className="form-input" value={form.record_date} onChange={(e) => setForm({ ...form, record_date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Appointment</label>
                  <select className="form-select" value={form.appointment_id || ''} onChange={(e) => setForm({ ...form, appointment_id: e.target.value || undefined })}>
                    <option value="">None</option>
                    {appointments.map((a) => <option key={a.id} value={a.id}>{a.appointment_number} - {a.patient_name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Chief Complaint</label>
                  <input className="form-input" value={form.chief_complaint || ''} onChange={(e) => setForm({ ...form, chief_complaint: e.target.value || undefined })} />
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Diagnosis</label>
                  <input className="form-input" value={form.diagnosis || ''} onChange={(e) => setForm({ ...form, diagnosis: e.target.value || undefined })} />
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Treatment Plan</label>
                  <textarea className="form-textarea" value={form.treatment_plan || ''} onChange={(e) => setForm({ ...form, treatment_plan: e.target.value || undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Medications</label>
                  <input className="form-input" value={form.medications || ''} onChange={(e) => setForm({ ...form, medications: e.target.value || undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Vital Signs</label>
                  <input className="form-input" value={form.vital_signs || ''} onChange={(e) => setForm({ ...form, vital_signs: e.target.value || undefined })} />
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Lab Results</label>
                  <textarea className="form-textarea" value={form.lab_results || ''} onChange={(e) => setForm({ ...form, lab_results: e.target.value || undefined })} />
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