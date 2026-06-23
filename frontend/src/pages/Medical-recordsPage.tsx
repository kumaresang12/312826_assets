import { useState, useEffect } from 'react';
import { list_medical_records, get_medical_record, create_medical_record, update_medical_record, delete_medical_record, list_patients, list_doctors } from '../api-client';
import type { MedicalRecordResponse, MedicalRecordCreate, MedicalRecordUpdate, MedicalRecordListParams, RecordType, PatientResponse, DoctorResponse } from '../types';
import { RECORD_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function MedicalRecordsPage() {
  const [records, setRecords] = useState<MedicalRecordResponse[]>([]);
  const [selectedRecord, setSelectedRecord] = useState<MedicalRecordResponse | null>(null);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [doctors, setDoctors] = useState<DoctorResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<MedicalRecordListParams>({
    patient_id: undefined,
    doctor_id: undefined,
    record_type: undefined,
    date_from: undefined,
    date_to: undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState<MedicalRecordCreate>({
    patient_id: '', doctor_id: '', record_type: 'consultation', record_date: '', diagnosis: ''
  });
  const [editForm, setEditForm] = useState<MedicalRecordUpdate>({});
  const [toast, setToast] = useState<string | null>(null);

  const loadRecords = async (params: MedicalRecordListParams) => {
    setLoading(true);
    try {
      const data = await list_medical_records(params);
      setRecords(data.items);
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
    loadRecords(filters);
    loadRefs();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleCreate = async () => {
    try {
      await create_medical_record(form);
      setShowModal(false);
      setForm({ patient_id: '', doctor_id: '', record_type: 'consultation', record_date: '', diagnosis: '' });
      setToast('Medical record created successfully');
      loadRecords(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEdit = async () => {
    if (!selectedRecord) return;
    try {
      const updated = await update_medical_record(selectedRecord.id, editForm);
      setSelectedRecord(updated);
      setEditMode(false);
      setToast('Medical record updated successfully');
      loadRecords(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (record: MedicalRecordResponse) => {
    if (!window.confirm(`Delete medical record ${record.record_number}?`)) return;
    try {
      await delete_medical_record(record.id);
      setToast('Medical record deleted');
      loadRecords(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openView = async (record: MedicalRecordResponse) => {
    try {
      const full = await get_medical_record(record.id);
      setSelectedRecord(full);
      setShowDetailModal(true);
      setEditMode(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEdit = (record: MedicalRecordResponse) => {
    setSelectedRecord(record);
    setEditForm({
      record_type: record.record_type, record_date: record.record_date, diagnosis: record.diagnosis,
      symptoms: record.symptoms, treatment: record.treatment, prescription: record.prescription, notes: record.notes
    });
    setEditMode(true);
    setShowDetailModal(true);
  };

  const columns: Column<MedicalRecordResponse>[] = [
    { key: 'record_number', header: 'ID' },
    { key: 'patient_name', header: 'Patient' },
    { key: 'doctor_name', header: 'Doctor', render: v => `Dr. ${v}` },
    { key: 'record_type', header: 'Type', render: v => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'record_date', header: 'Date' },
    { key: 'diagnosis', header: 'Diagnosis', render: v => <span className="text-truncate" title={String(v)}>{String(v).substring(0, 50)}{String(v).length > 50 ? '...' : ''}</span> },
    {
      key: 'id', header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => openView(row)} title="View">👁️</button>
          <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Medical Records</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Record</button>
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
          <label className="filter-label">Record Type</label>
          <select className="filter-select" value={filters.record_type || ''} onChange={e => setFilters({ ...filters, record_type: (e.target.value || undefined) as RecordType | undefined, page: 1 })}>
            <option value="">All Types</option>
            {RECORD_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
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
      <DataTable data={records} columns={columns} loading={loading} emptyMessage="No medical records found. Add your first record!" />
      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">Showing {records.length} of {total} records</div>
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
              <h2 className="modal-title">Add Medical Record</h2>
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
                  <label className="form-label required">Record Type</label>
                  <select className="form-select" value={form.record_type} onChange={e => setForm({ ...form, record_type: e.target.value as RecordType })}>
                    {RECORD_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Record Date</label>
                  <input type="date" className="form-input" value={form.record_date} onChange={e => setForm({ ...form, record_date: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Diagnosis</label>
                <textarea className="form-textarea" value={form.diagnosis} onChange={e => setForm({ ...form, diagnosis: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Symptoms</label>
                <textarea className="form-textarea" value={form.symptoms || ''} onChange={e => setForm({ ...form, symptoms: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Treatment</label>
                <textarea className="form-textarea" value={form.treatment || ''} onChange={e => setForm({ ...form, treatment: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Prescription</label>
                <textarea className="form-textarea" value={form.prescription || ''} onChange={e => setForm({ ...form, prescription: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Create Record</button>
            </div>
          </div>
        </div>
      )}
      {showDetailModal && selectedRecord && (
        <div className="modal-overlay" onClick={() => { setShowDetailModal(false); setEditMode(false); }}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h2 className="modal-title">{editMode ? 'Edit Medical Record' : 'Medical Record Details'}</h2>
              <button className="modal-close" onClick={() => { setShowDetailModal(false); setEditMode(false); }}>&times;</button>
            </div>
            <div className="modal-body">
              {editMode ? (
                <>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label required">Record Type</label>
                      <select className="form-select" value={editForm.record_type || ''} onChange={e => setEditForm({ ...editForm, record_type: e.target.value as RecordType })}>
                        {RECORD_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label required">Record Date</label>
                      <input type="date" className="form-input" value={editForm.record_date || ''} onChange={e => setEditForm({ ...editForm, record_date: e.target.value })} />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Diagnosis</label>
                    <textarea className="form-textarea" value={editForm.diagnosis || ''} onChange={e => setEditForm({ ...editForm, diagnosis: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Symptoms</label>
                    <textarea className="form-textarea" value={editForm.symptoms || ''} onChange={e => setEditForm({ ...editForm, symptoms: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Treatment</label>
                    <textarea className="form-textarea" value={editForm.treatment || ''} onChange={e => setEditForm({ ...editForm, treatment: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Prescription</label>
                    <textarea className="form-textarea" value={editForm.prescription || ''} onChange={e => setEditForm({ ...editForm, prescription: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Notes</label>
                    <textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm({ ...editForm, notes: e.target.value })} />
                  </div>
                </>
              ) : (
                <div className="detail-grid">
                  <div className="detail-item"><div className="detail-label">Record Number</div><div className="detail-value">{selectedRecord.record_number}</div></div>
                  <div className="detail-item"><div className="detail-label">Patient</div><div className="detail-value">{selectedRecord.patient_name}</div></div>
                  <div className="detail-item"><div className="detail-label">Doctor</div><div className="detail-value">Dr. {selectedRecord.doctor_name}</div></div>
                  <div className="detail-item"><div className="detail-label">Record Type</div><div className="detail-value"><span className={`pill pill-${selectedRecord.record_type}`}>{selectedRecord.record_type.replace('_', ' ')}</span></div></div>
                  <div className="detail-item"><div className="detail-label">Record Date</div><div className="detail-value">{selectedRecord.record_date}</div></div>
                  <div className="detail-item" style={{ gridColumn: '1 / -1' }}><div className="detail-label">Diagnosis</div><div className="detail-value">{selectedRecord.diagnosis}</div></div>
                  <div className="detail-item" style={{ gridColumn: '1 / -1' }}><div className="detail-label">Symptoms</div><div className="detail-value">{selectedRecord.symptoms || '-'}</div></div>
                  <div className="detail-item" style={{ gridColumn: '1 / -1' }}><div className="detail-label">Treatment</div><div className="detail-value">{selectedRecord.treatment || '-'}</div></div>
                  <div className="detail-item" style={{ gridColumn: '1 / -1' }}><div className="detail-label">Prescription</div><div className="detail-value">{selectedRecord.prescription || '-'}</div></div>
                  <div className="detail-item" style={{ gridColumn: '1 / -1' }}><div className="detail-label">Notes</div><div className="detail-value">{selectedRecord.notes || '-'}</div></div>
                  <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(selectedRecord.created_at).toLocaleString()}</div></div>
                  <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(selectedRecord.updated_at).toLocaleString()}</div></div>
                </div>
              )}
            </div>
            <div className="modal-footer">
              {editMode ? (
                <>
                  <button className="btn btn-secondary" onClick={() => setEditMode(false)}>Cancel</button>
                  <button className="btn btn-primary" onClick={handleEdit}>Save Changes</button>
                </>
              ) : (
                <>
                  <button className="btn btn-secondary" onClick={() => setShowDetailModal(false)}>Close</button>
                  <button className="btn btn-primary" onClick={() => setEditMode(true)}>Edit</button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}