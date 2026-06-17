import { useState, useEffect } from 'react';
import { list_medical_records, create_medical_record, update_medical_record, delete_medical_record, list_patients, list_providers, list_appointments } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { RECORD_TYPE_OPTIONS } from '../types';
import type { MedicalRecordResponse, MedicalRecordCreate, MedicalRecordUpdate, MedicalRecordListParams, PatientResponse, ProviderResponse, AppointmentResponse } from '../types';
export default function MedicalRecordsPage() {
  const [records, setRecords] = useState<MedicalRecordResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [providers, setProviders] = useState<ProviderResponse[]>([]);
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<MedicalRecordListParams>({
    patient_id: undefined, provider_id: undefined, record_type: undefined,
    date_from: undefined, date_to: undefined, page: 1, page_size: 20
  });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editingRecord, setEditingRecord] = useState<MedicalRecordResponse | null>(null);
  const [form, setForm] = useState<MedicalRecordCreate>({
    patient_id: '', provider_id: '', appointment_id: null, record_type: 'note',
    record_date: new Date().toISOString().split('T')[0], title: '', description: null,
    diagnosis_code: null, procedure_code: null, medication_name: null, dosage: null, lab_results: null
  });
  const [submitting, setSubmitting] = useState(false);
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
    loadRecords();
  }, [filters]);
  useEffect(() => {
    if (form.patient_id) {
      const loadPatientAppointments = async () => {
        try {
          const data = await list_appointments({ patient_id: form.patient_id, page_size: 50 });
          setAppointments(data.items);
        } catch (e) {
          console.error('Failed to load appointments', e);
        }
      };
      loadPatientAppointments();
    } else {
      setAppointments([]);
    }
  }, [form.patient_id]);
  const loadRecords = async () => {
    setLoading(true);
    try {
      const data = await list_medical_records(filters);
      setRecords(data.items);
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
      await create_medical_record(form);
      setShowModal(false);
      resetForm();
      loadRecords();
      showToast('Medical record created successfully');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleUpdate = async () => {
    if (!editingRecord) return;
    setSubmitting(true);
    try {
      const updateData: MedicalRecordUpdate = {
        record_type: form.record_type, record_date: form.record_date, title: form.title,
        description: form.description, diagnosis_code: form.diagnosis_code, procedure_code: form.procedure_code,
        medication_name: form.medication_name, dosage: form.dosage, lab_results: form.lab_results
      };
      await update_medical_record(editingRecord.id, updateData);
      setShowModal(false);
      setEditingRecord(null);
      resetForm();
      loadRecords();
      showToast('Medical record updated successfully');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this medical record?')) return;
    try {
      await delete_medical_record(id);
      loadRecords();
      showToast('Medical record deleted');
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const openEdit = (record: MedicalRecordResponse) => {
    setEditingRecord(record);
    setForm({
      patient_id: record.patient_id, provider_id: record.provider_id, appointment_id: record.appointment_id,
      record_type: record.record_type, record_date: record.record_date, title: record.title,
      description: record.description, diagnosis_code: record.diagnosis_code, procedure_code: record.procedure_code,
      medication_name: record.medication_name, dosage: record.dosage, lab_results: record.lab_results
    });
    setShowModal(true);
  };
  const resetForm = () => {
    setForm({
      patient_id: '', provider_id: '', appointment_id: null, record_type: 'note',
      record_date: new Date().toISOString().split('T')[0], title: '', description: null,
      diagnosis_code: null, procedure_code: null, medication_name: null, dosage: null, lab_results: null
    });
  };
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const getTypePill = (type: string) => {
    const colors: Record<string, string> = {
      observation: 'pill-blue', condition: 'pill-orange', medication: 'pill-purple', procedure: 'pill-teal', note: 'pill-gray'
    };
    return <span className={`pill ${colors[type] || 'pill-gray'}`}>{type}</span>;
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const columns: Column<MedicalRecordResponse>[] = [
    { key: 'record_number', header: 'Record #' },
    { key: 'patient_name', header: 'Patient Name' },
    { key: 'provider_name', header: 'Provider' },
    { key: 'record_type', header: 'Type', render: v => getTypePill(v as string) },
    { key: 'record_date', header: 'Date', render: v => formatDate(v as string) },
    { key: 'title', header: 'Title' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn btn-sm btn-secondary" onClick={() => openEdit(row)}>Edit</button>
        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>Delete</button>
      </div>
    )}
  ];
  if (error) return <div className="error">{error}</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Medical Records</h1>
        <button className="btn btn-primary" onClick={() => { setEditingRecord(null); resetForm(); setShowModal(true); }}>+ Add Record</button>
      </div>
      <div className="card">
        <div className="filters">
          <select className="filter-select" value={filters.patient_id || ''} onChange={e => setFilters(f => ({ ...f, patient_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Patients</option>
            {patients.map(p => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name} ({p.mrn})</option>)}
          </select>
          <select className="filter-select" value={filters.provider_id || ''} onChange={e => setFilters(f => ({ ...f, provider_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Providers</option>
            {providers.map(p => <option key={p.id} value={p.id}>Dr. {p.last_name}, {p.first_name}</option>)}
          </select>
          <select className="filter-select" value={filters.record_type || ''} onChange={e => setFilters(f => ({ ...f, record_type: e.target.value as MedicalRecordListParams['record_type'] || undefined, page: 1 }))}>
            <option value="">All Types</option>
            {RECORD_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <input type="date" className="filter-input" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
          <input type="date" className="filter-input" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
        </div>
        <DataTable data={records} columns={columns} loading={loading} emptyMessage="No medical records found." />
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
              <h2 className="modal-title">{editingRecord ? 'Edit Medical Record' : 'Add Medical Record'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Patient</label>
                <select className="form-select" value={form.patient_id} disabled={!!editingRecord} onChange={e => setForm(f => ({ ...f, patient_id: e.target.value, appointment_id: null }))}>
                  <option value="">Select Patient</option>
                  {patients.map(p => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name} ({p.mrn})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Provider</label>
                <select className="form-select" value={form.provider_id} disabled={!!editingRecord} onChange={e => setForm(f => ({ ...f, provider_id: e.target.value }))}>
                  <option value="">Select Provider</option>
                  {providers.map(p => <option key={p.id} value={p.id}>Dr. {p.last_name}, {p.first_name} - {p.specialty}</option>)}
                </select>
              </div>
              {appointments.length > 0 && (
                <div className="form-group">
                  <label className="form-label">Appointment (Optional)</label>
                  <select className="form-select" value={form.appointment_id || ''} onChange={e => setForm(f => ({ ...f, appointment_id: e.target.value || null }))}>
                    <option value="">No linked appointment</option>
                    {appointments.map(a => <option key={a.id} value={a.id}>{a.appointment_number} - {new Date(a.scheduled_at).toLocaleDateString()}</option>)}
                  </select>
                </div>
              )}
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Record Type</label>
                  <select className="form-select" value={form.record_type} onChange={e => setForm(f => ({ ...f, record_type: e.target.value as MedicalRecordCreate['record_type'] }))}>
                    {RECORD_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Record Date</label>
                  <input type="date" className="form-input" value={form.record_date} onChange={e => setForm(f => ({ ...f, record_date: e.target.value }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value || null }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Diagnosis Code</label>
                  <input className="form-input" value={form.diagnosis_code || ''} onChange={e => setForm(f => ({ ...f, diagnosis_code: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Procedure Code</label>
                  <input className="form-input" value={form.procedure_code || ''} onChange={e => setForm(f => ({ ...f, procedure_code: e.target.value || null }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Medication Name</label>
                  <input className="form-input" value={form.medication_name || ''} onChange={e => setForm(f => ({ ...f, medication_name: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Dosage</label>
                  <input className="form-input" value={form.dosage || ''} onChange={e => setForm(f => ({ ...f, dosage: e.target.value || null }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Lab Results</label>
                <textarea className="form-textarea" value={form.lab_results || ''} onChange={e => setForm(f => ({ ...f, lab_results: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={editingRecord ? handleUpdate : handleCreate}>
                {submitting ? 'Saving...' : editingRecord ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}