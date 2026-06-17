import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_medical_records, create_medical_record, update_medical_record, delete_medical_record, list_patients, list_providers } from '../api-client';
import type { MedicalRecordResponse, MedicalRecordCreate, MedicalRecordUpdate, MedicalRecordListParams, PatientResponse, ProviderResponse } from '../types';
import { RECORD_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function MedicalRecordsPage() {
  const navigate = useNavigate();
  const [records, setRecords] = useState<MedicalRecordResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [providers, setProviders] = useState<ProviderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<MedicalRecordListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editRecord, setEditRecord] = useState<MedicalRecordResponse | null>(null);
  const [form, setForm] = useState<MedicalRecordCreate>({ patient_id: '', provider_id: '', encounter_date: '', record_type: 'office_visit', chief_complaint: '' });
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async (params: MedicalRecordListParams) => {
    setLoading(true);
    try {
      const [rRes, pRes, prRes] = await Promise.all([list_medical_records(params), list_patients({ page_size: 100 }), list_providers({ page_size: 100 })]);
      setRecords(rRes.items);
      setTotal(rRes.total);
      setPage(rRes.page);
      setTotalPages(rRes.total_pages);
      setPatients(pRes.items);
      setProviders(prRes.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      await create_medical_record(form);
      setToast('Record created');
      setShowModal(false);
      resetForm();
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editRecord) return;
    try {
      const updateData: MedicalRecordUpdate = { chief_complaint: form.chief_complaint, subjective_notes: form.subjective_notes, objective_notes: form.objective_notes, assessment: form.assessment, plan: form.plan, diagnosis_codes: form.diagnosis_codes, vitals_blood_pressure: form.vitals_blood_pressure, vitals_heart_rate: form.vitals_heart_rate, vitals_temperature: form.vitals_temperature, vitals_weight: form.vitals_weight, vitals_height: form.vitals_height };
      await update_medical_record(editRecord.id, updateData);
      setToast('Record updated');
      setEditRecord(null);
      setShowModal(false);
      resetForm();
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this record?')) return;
    try {
      await delete_medical_record(id);
      setToast('Record deleted');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const resetForm = () => setForm({ patient_id: '', provider_id: '', encounter_date: '', record_type: 'office_visit', chief_complaint: '' });
  const openEdit = (r: MedicalRecordResponse) => {
    setEditRecord(r);
    setForm({ patient_id: r.patient_id, provider_id: r.provider_id, encounter_date: r.encounter_date, record_type: r.record_type, chief_complaint: r.chief_complaint, subjective_notes: r.subjective_notes, objective_notes: r.objective_notes, assessment: r.assessment, plan: r.plan, diagnosis_codes: r.diagnosis_codes, vitals_blood_pressure: r.vitals_blood_pressure, vitals_heart_rate: r.vitals_heart_rate, vitals_temperature: r.vitals_temperature, vitals_weight: r.vitals_weight, vitals_height: r.vitals_height });
    setShowModal(true);
  };
  const getTypePill = (type: string) => {
    const colors: Record<string, string> = { office_visit: 'pill-blue', follow_up: 'pill-cyan', initial_evaluation: 'pill-purple', procedure: 'pill-orange', lab_result: 'pill-green', imaging: 'pill-indigo' };
    return <span className={`pill ${colors[type] || 'pill-gray'}`}>{type.replace('_', ' ')}</span>;
  };
  const columns: Column<MedicalRecordResponse>[] = [
    { key: 'encounter_date', header: 'Date', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'patient_name', header: 'Patient' },
    { key: 'provider_name', header: 'Provider', render: v => `Dr. ${v}` },
    { key: 'record_type', header: 'Type', render: v => getTypePill(String(v)) },
    { key: 'chief_complaint', header: 'Chief Complaint', render: v => String(v).length > 50 ? String(v).substring(0, 50) + '...' : v },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="actions">
        <button className="btn btn-sm btn-primary" onClick={(e) => { e.stopPropagation(); navigate(`/medical-records/${r.id}`); }}>View</button>
        <button className="icon-btn" onClick={(e) => { e.stopPropagation(); openEdit(r); }}>✏️</button>
        <button className="icon-btn delete" onClick={(e) => { e.stopPropagation(); handleDelete(r.id); }}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Medical Records ({total})</h1>
        <button className="btn btn-primary" onClick={() => { resetForm(); setEditRecord(null); setShowModal(true); }}>+ Add Record</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Patient</label>
          <select onChange={e => setFilters(f => ({ ...f, patient_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Patients</option>
            {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Provider</label>
          <select onChange={e => setFilters(f => ({ ...f, provider_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Providers</option>
            {providers.map(p => <option key={p.id} value={p.id}>Dr. {p.first_name} {p.last_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Type</label>
          <select onChange={e => setFilters(f => ({ ...f, record_type: e.target.value as MedicalRecordListParams['record_type'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {RECORD_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>From</label>
          <input type="date" onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label>To</label>
          <input type="date" onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
        </div>
      </div>
      {loading ? <div className="loading">Loading...</div> : <DataTable data={records} columns={columns} />}
      {totalPages > 1 && (
        <div className="pagination">
          <button disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
          <span>Page {page} of {totalPages}</span>
          <button disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editRecord ? 'Edit Record' : 'Add Medical Record'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="required">Patient</label>
                  <select value={form.patient_id} onChange={e => setForm({ ...form, patient_id: e.target.value })} disabled={!!editRecord}>
                    <option value="">Select patient</option>
                    {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
                  </select>
                </div>
                <div className="form-group"><label className="required">Provider</label>
                  <select value={form.provider_id} onChange={e => setForm({ ...form, provider_id: e.target.value })} disabled={!!editRecord}>
                    <option value="">Select provider</option>
                    {providers.map(p => <option key={p.id} value={p.id}>Dr. {p.first_name} {p.last_name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="required">Encounter Date</label><input type="date" value={form.encounter_date} onChange={e => setForm({ ...form, encounter_date: e.target.value })} disabled={!!editRecord} /></div>
                <div className="form-group"><label className="required">Record Type</label>
                  <select value={form.record_type} onChange={e => setForm({ ...form, record_type: e.target.value as MedicalRecordCreate['record_type'] })} disabled={!!editRecord}>
                    {RECORD_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group"><label className="required">Chief Complaint</label><input value={form.chief_complaint} onChange={e => setForm({ ...form, chief_complaint: e.target.value })} /></div>
              <div className="form-group"><label>Subjective Notes</label><textarea value={form.subjective_notes || ''} onChange={e => setForm({ ...form, subjective_notes: e.target.value })} /></div>
              <div className="form-group"><label>Objective Notes</label><textarea value={form.objective_notes || ''} onChange={e => setForm({ ...form, objective_notes: e.target.value })} /></div>
              <div className="form-group"><label>Assessment</label><textarea value={form.assessment || ''} onChange={e => setForm({ ...form, assessment: e.target.value })} /></div>
              <div className="form-group"><label>Plan</label><textarea value={form.plan || ''} onChange={e => setForm({ ...form, plan: e.target.value })} /></div>
              <div className="form-group"><label>Diagnosis Codes</label><input value={form.diagnosis_codes || ''} onChange={e => setForm({ ...form, diagnosis_codes: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group"><label>Blood Pressure</label><input value={form.vitals_blood_pressure || ''} onChange={e => setForm({ ...form, vitals_blood_pressure: e.target.value })} placeholder="120/80" /></div>
                <div className="form-group"><label>Heart Rate</label><input type="number" value={form.vitals_heart_rate || ''} onChange={e => setForm({ ...form, vitals_heart_rate: e.target.value ? Number(e.target.value) : undefined })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Temperature (°F)</label><input type="number" step="0.1" value={form.vitals_temperature || ''} onChange={e => setForm({ ...form, vitals_temperature: e.target.value ? Number(e.target.value) : undefined })} /></div>
                <div className="form-group"><label>Weight (lbs)</label><input type="number" step="0.1" value={form.vitals_weight || ''} onChange={e => setForm({ ...form, vitals_weight: e.target.value ? Number(e.target.value) : undefined })} /></div>
              </div>
              <div className="form-group"><label>Height (in)</label><input type="number" step="0.1" value={form.vitals_height || ''} onChange={e => setForm({ ...form, vitals_height: e.target.value ? Number(e.target.value) : undefined })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editRecord ? handleUpdate : handleCreate}>{editRecord ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}