import { useState, useEffect } from 'react';
import { list_medical_records, list_patients, list_providers, create_medical_record, update_medical_record, delete_medical_record } from '../api-client';
import type { MedicalRecordResponse, MedicalRecordCreateRequest, MedicalRecordUpdateRequest, MedicalRecordListParams, PatientResponse, ProviderResponse } from '../types';
import { RECORD_TYPE_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
function formatDate(d: string) { return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); }
function recordTypePill(t: string) {
  const map: Record<string, string> = { clinical_note: 'pill-blue', lab_result: 'pill-green', prescription: 'pill-orange', imaging: 'pill-purple' };
  return <span className={`pill ${map[t] || 'pill-gray'}`}>{t.replace('_', ' ')}</span>;
}
export default function MedicalRecordsPage() {
  const [records, setRecords] = useState<MedicalRecordResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [providers, setProviders] = useState<ProviderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<MedicalRecordListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [createModal, setCreateModal] = useState(false);
  const [editModal, setEditModal] = useState(false);
  const [viewModal, setViewModal] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<MedicalRecordResponse | null>(null);
  const [createForm, setCreateForm] = useState<MedicalRecordCreateRequest>({ patient_id: '', provider_id: '', record_type: 'clinical_note', record_date: '' });
  const [editForm, setEditForm] = useState<MedicalRecordUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const loadData = async (p = page, f = filters) => {
    setLoading(true);
    try {
      const [recRes, patRes, provRes] = await Promise.all([
        list_medical_records({ ...f, page: p, page_size: 20 }),
        list_patients({ page_size: 100 }),
        list_providers({ page_size: 100 })
      ]);
      setRecords(recRes.items);
      setTotalPages(recRes.total_pages);
      setTotal(recRes.total);
      setPage(recRes.page);
      setPatients(patRes.items);
      setProviders(provRes.items);
    } catch (e) { showToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, []);
  const handleFilterChange = (key: keyof MedicalRecordListParams, value: string) => {
    const newFilters = { ...filters, [key]: value || undefined };
    setFilters(newFilters);
    loadData(1, newFilters);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_medical_record(createForm);
      setCreateModal(false);
      setCreateForm({ patient_id: '', provider_id: '', record_type: 'clinical_note', record_date: '' });
      loadData(1);
      showToast('Record created');
    } catch (e) { showToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleView = (r: MedicalRecordResponse) => {
    setSelectedRecord(r);
    setViewModal(true);
  };
  const handleEdit = (r: MedicalRecordResponse) => {
    setSelectedRecord(r);
    setEditForm({ record_type: r.record_type, record_date: r.record_date, chief_complaint: r.chief_complaint, diagnosis: r.diagnosis, diagnosis_code: r.diagnosis_code, treatment_plan: r.treatment_plan, medications: r.medications, allergies: r.allergies, vital_signs: r.vital_signs, lab_results: r.lab_results, notes: r.notes });
    setEditModal(true);
  };
  const handleUpdate = async () => {
    if (!selectedRecord) return;
    setSaving(true);
    try {
      await update_medical_record(selectedRecord.id, editForm);
      setEditModal(false);
      loadData();
      showToast('Record updated');
    } catch (e) { showToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (r: MedicalRecordResponse) => {
    if (!window.confirm('Delete this medical record?')) return;
    try {
      await delete_medical_record(r.id);
      loadData();
      showToast('Record deleted');
    } catch (e) { showToast((e as Error).message); }
  };
  const columns: Column<MedicalRecordResponse>[] = [
    { key: 'record_date', header: 'Date', render: v => formatDate(String(v)) },
    { key: 'patient_name', header: 'Patient' },
    { key: 'provider_name', header: 'Provider' },
    { key: 'record_type', header: 'Type', render: v => recordTypePill(String(v)) },
    { key: 'diagnosis', header: 'Diagnosis', render: v => v || '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn btn-secondary btn-sm" onClick={e => { e.stopPropagation(); handleView(row); }}>View</button>
        <button className="icon-btn" title="Edit" onClick={e => { e.stopPropagation(); handleEdit(row); }}>✏️</button>
        <button className="icon-btn danger" title="Delete" onClick={e => { e.stopPropagation(); handleDelete(row); }}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Medical Records</h1>
        <button className="btn btn-primary" onClick={() => setCreateModal(true)}>+ Add Record</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <span className="filter-label">Patient</span>
          <select className="select" onChange={e => handleFilterChange('patient_id', e.target.value)}>
            <option value="">All</option>
            {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <span className="filter-label">Provider</span>
          <select className="select" onChange={e => handleFilterChange('provider_id', e.target.value)}>
            <option value="">All</option>
            {providers.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <span className="filter-label">Type</span>
          <select className="select" onChange={e => handleFilterChange('record_type', e.target.value)}>
            <option value="">All</option>
            {RECORD_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <span className="filter-label">From</span>
          <input type="date" className="input" onChange={e => handleFilterChange('date_from', e.target.value)} />
        </div>
        <div className="filter-group">
          <span className="filter-label">To</span>
          <input type="date" className="input" onChange={e => handleFilterChange('date_to', e.target.value)} />
        </div>
      </div>
      <div className="card">
        <DataTable data={records} columns={columns} loading={loading} />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Showing {records.length} of {total}</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => loadData(page - 1)}>Prev</button>
              <span style={{ padding: '0 0.5rem' }}>{page} / {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => loadData(page + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {createModal && (
        <div className="modal-overlay" onClick={() => setCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Medical Record</h2><button className="icon-btn" onClick={() => setCreateModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group"><label className="form-label">Patient <span className="required">*</span></label><select className="select" value={createForm.patient_id} onChange={e => setCreateForm({ ...createForm, patient_id: e.target.value })}><option value="">Select patient</option>{patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Provider <span className="required">*</span></label><select className="select" value={createForm.provider_id} onChange={e => setCreateForm({ ...createForm, provider_id: e.target.value })}><option value="">Select provider</option>{providers.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Type <span className="required">*</span></label><select className="select" value={createForm.record_type} onChange={e => setCreateForm({ ...createForm, record_type: e.target.value as typeof createForm.record_type })}>{RECORD_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Record Date <span className="required">*</span></label><input type="date" className="input" value={createForm.record_date} onChange={e => setCreateForm({ ...createForm, record_date: e.target.value })} /></div>
                <div className="form-group full"><label className="form-label">Chief Complaint</label><input className="input" value={createForm.chief_complaint || ''} onChange={e => setCreateForm({ ...createForm, chief_complaint: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Diagnosis</label><input className="input" value={createForm.diagnosis || ''} onChange={e => setCreateForm({ ...createForm, diagnosis: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Diagnosis Code</label><input className="input" value={createForm.diagnosis_code || ''} onChange={e => setCreateForm({ ...createForm, diagnosis_code: e.target.value })} /></div>
                <div className="form-group full"><label className="form-label">Treatment Plan</label><textarea className="textarea" value={createForm.treatment_plan || ''} onChange={e => setCreateForm({ ...createForm, treatment_plan: e.target.value })} /></div>
                <div className="form-group full"><label className="form-label">Medications</label><textarea className="textarea" value={createForm.medications || ''} onChange={e => setCreateForm({ ...createForm, medications: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Allergies</label><input className="input" value={createForm.allergies || ''} onChange={e => setCreateForm({ ...createForm, allergies: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Vital Signs</label><input className="input" value={createForm.vital_signs || ''} onChange={e => setCreateForm({ ...createForm, vital_signs: e.target.value })} /></div>
                <div className="form-group full"><label className="form-label">Lab Results</label><textarea className="textarea" value={createForm.lab_results || ''} onChange={e => setCreateForm({ ...createForm, lab_results: e.target.value })} /></div>
                <div className="form-group full"><label className="form-label">Notes</label><textarea className="textarea" value={createForm.notes || ''} onChange={e => setCreateForm({ ...createForm, notes: e.target.value })} /></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setCreateModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate} disabled={saving}>{saving ? 'Saving...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Medical Record</h2><button className="icon-btn" onClick={() => setEditModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group"><label className="form-label">Type</label><select className="select" value={editForm.record_type || ''} onChange={e => setEditForm({ ...editForm, record_type: e.target.value as typeof editForm.record_type })}>{RECORD_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Record Date</label><input type="date" className="input" value={editForm.record_date || ''} onChange={e => setEditForm({ ...editForm, record_date: e.target.value })} /></div>
                <div className="form-group full"><label className="form-label">Chief Complaint</label><input className="input" value={editForm.chief_complaint || ''} onChange={e => setEditForm({ ...editForm, chief_complaint: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Diagnosis</label><input className="input" value={editForm.diagnosis || ''} onChange={e => setEditForm({ ...editForm, diagnosis: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Diagnosis Code</label><input className="input" value={editForm.diagnosis_code || ''} onChange={e => setEditForm({ ...editForm, diagnosis_code: e.target.value })} /></div>
                <div className="form-group full"><label className="form-label">Treatment Plan</label><textarea className="textarea" value={editForm.treatment_plan || ''} onChange={e => setEditForm({ ...editForm, treatment_plan: e.target.value })} /></div>
                <div className="form-group full"><label className="form-label">Medications</label><textarea className="textarea" value={editForm.medications || ''} onChange={e => setEditForm({ ...editForm, medications: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Allergies</label><input className="input" value={editForm.allergies || ''} onChange={e => setEditForm({ ...editForm, allergies: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Vital Signs</label><input className="input" value={editForm.vital_signs || ''} onChange={e => setEditForm({ ...editForm, vital_signs: e.target.value })} /></div>
                <div className="form-group full"><label className="form-label">Lab Results</label><textarea className="textarea" value={editForm.lab_results || ''} onChange={e => setEditForm({ ...editForm, lab_results: e.target.value })} /></div>
                <div className="form-group full"><label className="form-label">Notes</label><textarea className="textarea" value={editForm.notes || ''} onChange={e => setEditForm({ ...editForm, notes: e.target.value })} /></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {viewModal && selectedRecord && (
        <div className="modal-overlay" onClick={() => setViewModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Medical Record Details</h2><button className="icon-btn" onClick={() => setViewModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="detail-section">
                <div className="detail-grid">
                  <div className="detail-item"><div className="detail-label">Patient</div><div className="detail-value">{selectedRecord.patient_name}</div></div>
                  <div className="detail-item"><div className="detail-label">MRN</div><div className="detail-value">{selectedRecord.patient_mrn}</div></div>
                  <div className="detail-item"><div className="detail-label">Provider</div><div className="detail-value">{selectedRecord.provider_name}</div></div>
                  <div className="detail-item"><div className="detail-label">Date</div><div className="detail-value">{formatDate(selectedRecord.record_date)}</div></div>
                  <div className="detail-item"><div className="detail-label">Type</div><div className="detail-value">{recordTypePill(selectedRecord.record_type)}</div></div>
                </div>
              </div>
              <div className="detail-section">
                <h3 className="detail-section-title">Clinical Information</h3>
                <div className="detail-grid">
                  <div className="detail-item"><div className="detail-label">Chief Complaint</div><div className="detail-value">{selectedRecord.chief_complaint || '-'}</div></div>
                  <div className="detail-item"><div className="detail-label">Diagnosis</div><div className="detail-value">{selectedRecord.diagnosis || '-'}</div></div>
                  <div className="detail-item"><div className="detail-label">Diagnosis Code</div><div className="detail-value">{selectedRecord.diagnosis_code || '-'}</div></div>
                  <div className="detail-item"><div className="detail-label">Vital Signs</div><div className="detail-value">{selectedRecord.vital_signs || '-'}</div></div>
                  <div className="detail-item"><div className="detail-label">Allergies</div><div className="detail-value">{selectedRecord.allergies || '-'}</div></div>
                </div>
              </div>
              {selectedRecord.treatment_plan && <div className="detail-section"><h3 className="detail-section-title">Treatment Plan</h3><p>{selectedRecord.treatment_plan}</p></div>}
              {selectedRecord.medications && <div className="detail-section"><h3 className="detail-section-title">Medications</h3><p>{selectedRecord.medications}</p></div>}
              {selectedRecord.lab_results && <div className="detail-section"><h3 className="detail-section-title">Lab Results</h3><p>{selectedRecord.lab_results}</p></div>}
              {selectedRecord.notes && <div className="detail-section"><h3 className="detail-section-title">Notes</h3><p>{selectedRecord.notes}</p></div>}
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setViewModal(false)}>Close</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}