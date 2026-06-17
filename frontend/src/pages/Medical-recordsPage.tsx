import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_medical_records, create_medical_record, update_medical_record, delete_medical_record, list_patients, list_providers } from '../api-client';
import type { MedicalRecordResponse, MedicalRecordCreateRequest, MedicalRecordUpdateRequest, MedicalRecordListParams, PatientResponse, ProviderResponse } from '../types';
import { RECORD_TYPE_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
function formatDateTime(d: string) {
  return new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}
function getTypePill(type: string) {
  const colors: Record<string, string> = { observation: 'pill-blue', condition: 'pill-red', medication: 'pill-purple', procedure: 'pill-orange', lab_result: 'pill-teal', clinical_note: 'pill-gray' };
  return <span className={`pill ${colors[type] || 'pill-gray'}`}>{type.replace('_', ' ')}</span>;
}
export default function MedicalRecordsPage() {
  const navigate = useNavigate();
  const [records, setRecords] = useState<MedicalRecordResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<MedicalRecordListParams>({ page: 1, page_size: 20 });
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [providers, setProviders] = useState<ProviderResponse[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editRecord, setEditRecord] = useState<MedicalRecordResponse | null>(null);
  const [form, setForm] = useState<MedicalRecordCreateRequest>({ patient_id: '', provider_id: '', record_type: 'observation', title: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const loadData = async (params: MedicalRecordListParams) => {
    setLoading(true);
    try {
      const res = await list_medical_records(params);
      setRecords(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };
  const loadDropdowns = async () => {
    try {
      const [pRes, prRes] = await Promise.all([list_patients({ page_size: 100 }), list_providers({ page_size: 100 })]);
      setPatients(pRes.items);
      setProviders(prRes.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => { loadDropdowns(); }, []);
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleCreate = () => {
    setEditRecord(null);
    setForm({ patient_id: '', provider_id: '', record_type: 'observation', title: '' });
    setShowModal(true);
  };
  const handleEdit = (r: MedicalRecordResponse) => {
    setEditRecord(r);
    setForm({ patient_id: r.patient_id, provider_id: r.provider_id, record_type: r.record_type, title: r.title, description: r.description, recorded_at: r.recorded_at?.slice(0, 16), icd_code: r.icd_code, cpt_code: r.cpt_code, value: r.value, unit: r.unit });
    setShowModal(true);
  };
  const handleDelete = async (r: MedicalRecordResponse) => {
    if (!window.confirm('Delete this record?')) return;
    try {
      await delete_medical_record(r.id);
      setToast({ msg: 'Record deleted', type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editRecord) {
        const upd: MedicalRecordUpdateRequest = { title: form.title, description: form.description, icd_code: form.icd_code, cpt_code: form.cpt_code, value: form.value, unit: form.unit };
        await update_medical_record(editRecord.id, upd);
        setToast({ msg: 'Record updated', type: 'success' });
      } else {
        await create_medical_record(form);
        setToast({ msg: 'Record created', type: 'success' });
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const columns: Column<MedicalRecordResponse>[] = [
    { key: 'recorded_at', header: 'Recorded', render: v => formatDateTime(v as string) },
    { key: 'patient_name', header: 'Patient' },
    { key: 'record_type', header: 'Type', render: v => getTypePill(v as string) },
    { key: 'title', header: 'Title' },
    { key: 'provider_name', header: 'Provider', render: v => `Dr. ${v}` }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Medical Records</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ Add Record</button>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.patient_id || ''} onChange={e => setFilters(f => ({ ...f, patient_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Patients</option>
          {patients.map(p => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name}</option>)}
        </select>
        <select className="filter-select" value={filters.provider_id || ''} onChange={e => setFilters(f => ({ ...f, provider_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Providers</option>
          {providers.map(p => <option key={p.id} value={p.id}>Dr. {p.last_name}, {p.first_name}</option>)}
        </select>
        <select className="filter-select" value={filters.record_type || ''} onChange={e => setFilters(f => ({ ...f, record_type: e.target.value as MedicalRecordListParams['record_type'] || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {RECORD_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
        </select>
        <input type="date" className="filter-input" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
        <input type="date" className="filter-input" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : records.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state-text">No medical records found</p>
            <button className="btn btn-primary" onClick={handleCreate}>Add Record</button>
          </div>
        ) : (
          <>
            <DataTable data={records} columns={columns} onView={r => navigate(`/medical-records/${r.id}`)} onEdit={handleEdit} onDelete={handleDelete} />
            <div className="pagination">
              <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
              <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editRecord ? 'Edit Record' : 'Add Record'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Patient <span className="required">*</span></label>
                  <select className="form-select" required value={form.patient_id} onChange={e => setForm(f => ({ ...f, patient_id: e.target.value }))} disabled={!!editRecord}>
                    <option value="">Select patient...</option>
                    {patients.map(p => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name} ({p.mrn})</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Provider <span className="required">*</span></label>
                  <select className="form-select" required value={form.provider_id} onChange={e => setForm(f => ({ ...f, provider_id: e.target.value }))} disabled={!!editRecord}>
                    <option value="">Select provider...</option>
                    {providers.map(p => <option key={p.id} value={p.id}>Dr. {p.last_name}, {p.first_name}</option>)}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Record Type <span className="required">*</span></label>
                    <select className="form-select" required value={form.record_type} onChange={e => setForm(f => ({ ...f, record_type: e.target.value as typeof form.record_type }))} disabled={!!editRecord}>
                      {RECORD_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Recorded At</label>
                    <input className="form-input" type="datetime-local" value={form.recorded_at || ''} onChange={e => setForm(f => ({ ...f, recorded_at: e.target.value || undefined }))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Title <span className="required">*</span></label>
                  <input className="form-input" required value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value || undefined }))} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">ICD Code</label>
                    <input className="form-input" value={form.icd_code || ''} onChange={e => setForm(f => ({ ...f, icd_code: e.target.value || undefined }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">CPT Code</label>
                    <input className="form-input" value={form.cpt_code || ''} onChange={e => setForm(f => ({ ...f, cpt_code: e.target.value || undefined }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Value</label>
                    <input className="form-input" value={form.value || ''} onChange={e => setForm(f => ({ ...f, value: e.target.value || undefined }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Unit</label>
                    <input className="form-input" value={form.unit || ''} onChange={e => setForm(f => ({ ...f, unit: e.target.value || undefined }))} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}