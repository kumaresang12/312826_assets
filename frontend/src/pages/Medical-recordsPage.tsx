import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_medical_records, create_medical_record, update_medical_record, delete_medical_record, list_patients, list_providers } from '../api-client';
import type { MedicalRecordResponse, MedicalRecordCreate, MedicalRecordUpdate, MedicalRecordListParams, PatientResponse, ProviderResponse, RecordType } from '../types';
import { RECORD_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
export default function MedicalRecordsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [records, setRecords] = useState<MedicalRecordResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<MedicalRecordListParams>({ page: 1, page_size: 20, patient_id: searchParams.get('patient_id') || undefined });
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [providers, setProviders] = useState<ProviderResponse[]>([]);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<MedicalRecordResponse | null>(null);
  const [form, setForm] = useState<MedicalRecordCreate>({ patient_id: '', provider_id: '', encounter_date: '', record_type: 'office_visit', chief_complaint: '' });
  const [saving, setSaving] = useState(false);
  const loadData = async (params: MedicalRecordListParams) => {
    setLoading(true);
    try {
      const res = await list_medical_records(params);
      setRecords(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => {
    const load = async () => {
      try {
        const [p, pr] = await Promise.all([list_patients({ page_size: 100 }), list_providers({ page_size: 100 })]);
        setPatients(p.items);
        setProviders(pr.items);
      } catch (e) {
        console.error(e);
      }
    };
    load();
  }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreate = () => {
    setEditRecord(null);
    setForm({ patient_id: searchParams.get('patient_id') || '', provider_id: '', encounter_date: new Date().toISOString().split('T')[0], record_type: 'office_visit', chief_complaint: '', appointment_id: searchParams.get('appointment_id') || undefined });
    setModalOpen(true);
  };
  const openEdit = (r: MedicalRecordResponse) => {
    setEditRecord(r);
    setForm({ patient_id: r.patient_id, provider_id: r.provider_id, encounter_date: r.encounter_date, record_type: r.record_type, chief_complaint: r.chief_complaint, subjective_notes: r.subjective_notes, objective_notes: r.objective_notes, assessment: r.assessment, plan: r.plan, diagnosis_codes: r.diagnosis_codes, vitals_bp: r.vitals_bp, vitals_pulse: r.vitals_pulse, vitals_temp: r.vitals_temp, vitals_weight: r.vitals_weight, vitals_height: r.vitals_height });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editRecord) {
        const updated = await update_medical_record(editRecord.id, form as MedicalRecordUpdate);
        setRecords(prev => prev.map(r => r.id === editRecord.id ? updated : r));
        setToast({ msg: 'Record updated', type: 'success' });
      } else {
        const created = await create_medical_record(form);
        setRecords(prev => [created, ...prev]);
        setTotal(t => t + 1);
        setToast({ msg: 'Record created', type: 'success' });
      }
      setModalOpen(false);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (r: MedicalRecordResponse) => {
    if (!window.confirm('Delete this record?')) return;
    try {
      await delete_medical_record(r.id);
      setRecords(prev => prev.filter(rec => rec.id !== r.id));
      setTotal(t => t - 1);
      setToast({ msg: 'Record deleted', type: 'success' });
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    }
  };
  const columns: Column<MedicalRecordResponse>[] = [
    { key: 'encounter_date', header: 'Encounter Date', render: v => formatDate(v as string) },
    { key: 'patient_name', header: 'Patient Name' },
    { key: 'patient_mrn', header: 'Patient MRN' },
    { key: 'provider_name', header: 'Provider' },
    { key: 'record_type', header: 'Record Type', render: v => <span className={`pill pill-${v}`}>{(v as string).replace(/_/g, ' ')}</span> },
    { key: 'chief_complaint', header: 'Chief Complaint', render: v => (v as string)?.slice(0, 50) + ((v as string)?.length > 50 ? '...' : '') },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="icon-btn" title="View" onClick={(e) => { e.stopPropagation(); navigate(`/medical-records/${row.id}`); }}>👁️</button>
        <button className="icon-btn" title="Edit" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>✏️</button>
        <button className="icon-btn danger" title="Delete" onClick={(e) => { e.stopPropagation(); handleDelete(row); }}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Medical Records</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Create Record</button>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.patient_id || ''} onChange={e => setFilters(f => ({ ...f, patient_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Patients</option>
          {patients.map(p => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name} ({p.mrn})</option>)}
        </select>
        <select className="filter-select" value={filters.provider_id || ''} onChange={e => setFilters(f => ({ ...f, provider_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Providers</option>
          {providers.map(p => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name}</option>)}
        </select>
        <select className="filter-select" value={filters.record_type || ''} onChange={e => setFilters(f => ({ ...f, record_type: e.target.value as RecordType || undefined, page: 1 }))}>
          <option value="">All Record Types</option>
          {RECORD_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
        </select>
        <input type="date" className="filter-input" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
        <input type="date" className="filter-input" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
      </div>
      <DataTable data={records} columns={columns} keyField="id" loading={loading} emptyMessage="No medical records found." page={filters.page} pageSize={filters.page_size} total={total} onPageChange={p => setFilters(f => ({ ...f, page: p }))} />
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal wide" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editRecord ? 'Edit Medical Record' : 'Create Medical Record'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Patient</label><select className="form-select" value={form.patient_id} onChange={e => setForm(f => ({ ...f, patient_id: e.target.value }))} disabled={!!editRecord}><option value="">Select patient</option>{patients.map(p => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name} ({p.mrn})</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Provider</label><select className="form-select" value={form.provider_id} onChange={e => setForm(f => ({ ...f, provider_id: e.target.value }))} disabled={!!editRecord}><option value="">Select provider</option>{providers.map(p => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Encounter Date</label><input type="date" className="form-input" value={form.encounter_date} onChange={e => setForm(f => ({ ...f, encounter_date: e.target.value }))} disabled={!!editRecord} /></div>
                <div className="form-group"><label className="form-label required">Record Type</label><select className="form-select" value={form.record_type} onChange={e => setForm(f => ({ ...f, record_type: e.target.value as RecordType }))} disabled={!!editRecord}>{RECORD_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}</select></div>
              </div>
              <div className="form-group"><label className="form-label required">Chief Complaint</label><textarea className="form-textarea" value={form.chief_complaint} onChange={e => setForm(f => ({ ...f, chief_complaint: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Subjective Notes</label><textarea className="form-textarea" value={form.subjective_notes || ''} onChange={e => setForm(f => ({ ...f, subjective_notes: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Objective Notes</label><textarea className="form-textarea" value={form.objective_notes || ''} onChange={e => setForm(f => ({ ...f, objective_notes: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Assessment</label><textarea className="form-textarea" value={form.assessment || ''} onChange={e => setForm(f => ({ ...f, assessment: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Plan</label><textarea className="form-textarea" value={form.plan || ''} onChange={e => setForm(f => ({ ...f, plan: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Diagnosis Codes</label><input className="form-input" value={form.diagnosis_codes || ''} onChange={e => setForm(f => ({ ...f, diagnosis_codes: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Blood Pressure</label><input className="form-input" placeholder="120/80" value={form.vitals_bp || ''} onChange={e => setForm(f => ({ ...f, vitals_bp: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Pulse</label><input type="number" className="form-input" value={form.vitals_pulse || ''} onChange={e => setForm(f => ({ ...f, vitals_pulse: e.target.value ? Number(e.target.value) : undefined }))} /></div>
                <div className="form-group"><label className="form-label">Temp (°F)</label><input type="number" step="0.1" className="form-input" value={form.vitals_temp || ''} onChange={e => setForm(f => ({ ...f, vitals_temp: e.target.value ? Number(e.target.value) : undefined }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Weight (lbs)</label><input type="number" step="0.1" className="form-input" value={form.vitals_weight || ''} onChange={e => setForm(f => ({ ...f, vitals_weight: e.target.value ? Number(e.target.value) : undefined }))} /></div>
                <div className="form-group"><label className="form-label">Height (in)</label><input type="number" step="0.1" className="form-input" value={form.vitals_height || ''} onChange={e => setForm(f => ({ ...f, vitals_height: e.target.value ? Number(e.target.value) : undefined }))} /></div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}