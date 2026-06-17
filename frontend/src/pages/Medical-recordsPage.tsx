import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_medical_records, create_medical_record, update_medical_record, delete_medical_record, list_patients, list_providers, list_appointments } from '../api-client';
import type { MedicalRecordResponse, MedicalRecordCreate, MedicalRecordUpdate, MedicalRecordListParams, PatientResponse, ProviderResponse, AppointmentResponse } from '../types';
import { RECORD_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const typePill = (t: string) => {
  const cls = t === 'clinical_note' ? 'pill-blue' : t === 'lab_result' ? 'pill-green' : t === 'prescription' ? 'pill-orange' : 'pill-red';
  return <span className={`pill ${cls}`}>{t.replace('_', ' ')}</span>;
};
export default function MedicalRecordsPage() {
  const navigate = useNavigate();
  const [records, setRecords] = useState<MedicalRecordResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [providers, setProviders] = useState<ProviderResponse[]>([]);
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<MedicalRecordListParams>({ patient_id: undefined, provider_id: undefined, record_type: undefined, date_from: undefined, date_to: undefined, page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editRecord, setEditRecord] = useState<MedicalRecordResponse | null>(null);
  const [form, setForm] = useState<MedicalRecordCreate>({ patient_id: '', provider_id: '', record_type: 'clinical_note', record_date: '', title: '' });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (p: MedicalRecordListParams) => {
    setLoading(true);
    try {
      const res = await list_medical_records(p);
      setRecords(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [pRes, prRes, aRes] = await Promise.all([list_patients({ page_size: 100 }), list_providers({ page_size: 100 }), list_appointments({ page_size: 100 })]);
        setPatients(pRes.items);
        setProviders(prRes.items);
        setAppointments(aRes.items);
      } catch (e) { console.error(e); }
    };
    loadOptions();
  }, []);
  const openCreate = () => {
    setEditRecord(null);
    setForm({ patient_id: '', provider_id: '', record_type: 'clinical_note', record_date: new Date().toISOString().split('T')[0], title: '' });
    setShowModal(true);
  };
  const openEdit = (r: MedicalRecordResponse) => {
    setEditRecord(r);
    setForm({ patient_id: r.patient_id, provider_id: r.provider_id, appointment_id: r.appointment_id, record_type: r.record_type, record_date: r.record_date, title: r.title, content: r.content, diagnosis_codes: r.diagnosis_codes, medications: r.medications });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editRecord) {
        const updated = await update_medical_record(editRecord.id, { title: form.title, content: form.content, diagnosis_codes: form.diagnosis_codes, medications: form.medications } as MedicalRecordUpdate);
        setRecords(rs => rs.map(r => r.id === updated.id ? updated : r));
        setToast('Record updated');
      } else {
        const created = await create_medical_record(form);
        setRecords(rs => [created, ...rs]);
        setToast('Record created');
      }
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this record?')) return;
    try {
      await delete_medical_record(id);
      setRecords(rs => rs.filter(r => r.id !== id));
      setToast('Record deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const columns: Column<MedicalRecordResponse>[] = [
    { key: 'record_date', header: 'Date', render: v => new Date(v as string).toLocaleDateString() },
    { key: 'patient_name', header: 'Patient' },
    { key: 'provider_name', header: 'Provider' },
    { key: 'record_type', header: 'Type', render: v => typePill(v as string) },
    { key: 'title', header: 'Title' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Medical Records</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Record</button>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.patient_id || ''} onChange={e => setFilters(f => ({ ...f, patient_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Patients</option>
          {patients.map(p => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name}</option>)}
        </select>
        <select className="filter-select" value={filters.provider_id || ''} onChange={e => setFilters(f => ({ ...f, provider_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Providers</option>
          {providers.map(p => <option key={p.id} value={p.id}>Dr. {p.last_name}</option>)}
        </select>
        <select className="filter-select" value={filters.record_type || ''} onChange={e => setFilters(f => ({ ...f, record_type: e.target.value as MedicalRecordListParams['record_type'] || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {RECORD_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
        </select>
        <input type="date" className="filter-input" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
        <input type="date" className="filter-input" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="error">{error}</div> : records.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-text">No medical records found.</div>
            <button className="btn btn-primary" onClick={openCreate}>Add Record</button>
          </div>
        ) : (
          <>
            <DataTable data={records} columns={columns} onRowClick={r => navigate(`/medical-records/${r.id}`)} actions={r => (
              <>
                <button className="btn-icon" onClick={() => openEdit(r)}>✏️</button>
                <button className="btn-icon" onClick={() => handleDelete(r.id)}>🗑️</button>
              </>
            )} />
            <div className="pagination">
              <div className="pagination-info">Showing {records.length} of {total}</div>
              <div className="pagination-controls">
                <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
                <span>Page {page} of {totalPages}</span>
                <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">{editRecord ? 'Edit Record' : 'Add Record'}</div>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Patient</label><select className="form-select" value={form.patient_id} onChange={e => setForm(f => ({ ...f, patient_id: e.target.value }))} disabled={!!editRecord}><option value="">Select patient...</option>{patients.map(p => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Provider</label><select className="form-select" value={form.provider_id} onChange={e => setForm(f => ({ ...f, provider_id: e.target.value }))} disabled={!!editRecord}><option value="">Select provider...</option>{providers.map(p => <option key={p.id} value={p.id}>Dr. {p.last_name}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Type</label><select className="form-select" value={form.record_type} onChange={e => setForm(f => ({ ...f, record_type: e.target.value as MedicalRecordCreate['record_type'] }))} disabled={!!editRecord}>{RECORD_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Date</label><input type="date" className="form-input" value={form.record_date} onChange={e => setForm(f => ({ ...f, record_date: e.target.value }))} disabled={!!editRecord} /></div>
              </div>
              <div className="form-group"><label className="form-label">Appointment</label><select className="form-select" value={form.appointment_id || ''} onChange={e => setForm(f => ({ ...f, appointment_id: e.target.value || undefined }))} disabled={!!editRecord}><option value="">None</option>{appointments.filter(a => a.patient_id === form.patient_id).map(a => <option key={a.id} value={a.id}>{new Date(a.scheduled_at).toLocaleString()}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Title</label><input className="form-input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Content</label><textarea className="form-textarea" value={form.content || ''} onChange={e => setForm(f => ({ ...f, content: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Diagnosis Codes</label><input className="form-input" value={form.diagnosis_codes || ''} onChange={e => setForm(f => ({ ...f, diagnosis_codes: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Medications</label><input className="form-input" value={form.medications || ''} onChange={e => setForm(f => ({ ...f, medications: e.target.value }))} /></div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleSubmit}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}