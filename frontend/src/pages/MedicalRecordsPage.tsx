import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { get_medical_records, create_medical_record, update_medical_record, delete_medical_record, get_patients, get_clinicians } from '../api-client';
import type { MedicalRecordResponse, MedicalRecordCreateRequest, MedicalRecordUpdateRequest, MedicalRecordListParams, PatientResponse, ClinicianResponse } from '../types';
import { RECORD_TYPE_OPTIONS, SEVERITY_OPTIONS } from '../types';

export default function MedicalRecordsPage() {
  const navigate = useNavigate();
  const [records, setRecords] = useState<MedicalRecordResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [clinicians, setClinicians] = useState<ClinicianResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<MedicalRecordResponse | null>(null);
  const [createForm, setCreateForm] = useState<MedicalRecordCreateRequest>({
    patient_id: '',
    record_type: 'clinical_note',
    title: '',
    content: '',
    date_recorded: ''
  });
  const [editForm, setEditForm] = useState<MedicalRecordUpdateRequest | null>(null);
  const [filters, setFilters] = useState<MedicalRecordListParams>({});
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);

  useEffect(() => {
    loadData();
    loadPatients();
    loadClinicians();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await get_medical_records(filters);
      setRecords(data.data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadPatients = async () => {
    try {
      const data = await get_patients({ page_size: 100 });
      setPatients(data.data);
    } catch (err) {
      console.error('Failed to load patients:', err);
    }
  };

  const loadClinicians = async () => {
    try {
      const data = await get_clinicians({ page_size: 100 });
      setClinicians(data.data);
    } catch (err) {
      console.error('Failed to load clinicians:', err);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newRecord = await create_medical_record(createForm);
      setRecords([...records, newRecord]);
      setShowCreateModal(false);
      setCreateForm({
        patient_id: '',
        record_type: 'clinical_note',
        title: '',
        content: '',
        date_recorded: ''
      });
      setToast('Medical record created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecord || !editForm) return;
    try {
      const updatedRecord = await update_medical_record(selectedRecord.id, editForm);
      setRecords(records.map(r => r.id === selectedRecord.id ? updatedRecord : r));
      setShowEditModal(false);
      setSelectedRecord(null);
      setEditForm(null);
      setToast('Medical record updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (record: MedicalRecordResponse) => {
    if (!window.confirm('Are you sure you want to delete this medical record?')) return;
    try {
      await delete_medical_record(record.id);
      setRecords(records.filter(r => r.id !== record.id));
      setToast('Medical record deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleSeverityUpdate = async (record: MedicalRecordResponse, newSeverity: string) => {
    try {
      const updatedRecord = await update_medical_record(record.id, { severity: newSeverity as any });
      setRecords(records.map(r => r.id === record.id ? updatedRecord : r));
      setToast('Severity updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = (record: MedicalRecordResponse) => {
    setSelectedRecord(record);
    setEditForm({
      title: record.title,
      content: record.content,
      severity: record.severity,
      date_recorded: record.date_recorded
    });
    setShowEditModal(true);
  };

  const updateFilters = (newFilters: Partial<MedicalRecordListParams>) => {
    const updated = { ...filters, ...newFilters };
    if (selectedTypes.length > 0) {
      updated.record_type = selectedTypes;
    }
    setFilters(updated);
  };

  const handleTypeFilter = (type: string, checked: boolean) => {
    let newTypes: string[];
    if (checked) {
      newTypes = [...selectedTypes, type];
    } else {
      newTypes = selectedTypes.filter(t => t !== type);
    }
    setSelectedTypes(newTypes);
    updateFilters({ record_type: newTypes.length > 0 ? newTypes : undefined });
  };

  const columns: Column<MedicalRecordResponse>[] = [
    { key: 'patient_name', header: 'Patient' },
    { key: 'clinician_name', header: 'Clinician' },
    {
      key: 'record_type',
      header: 'Type',
      render: (value) => (
        <span className={`status-pill record-${String(value)}`}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    { key: 'title', header: 'Title' },
    {
      key: 'severity',
      header: 'Severity',
      render: (value, row) => (
        <select
          value={String(value)}
          onChange={(e) => handleSeverityUpdate(row, e.target.value)}
          className={`status-pill severity-${String(value)}`}
        >
          {SEVERITY_OPTIONS.map(severity => (
            <option key={severity} value={severity}>{severity}</option>
          ))}
        </select>
      )
    },
    {
      key: 'date_recorded',
      header: 'Date Recorded',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/medical-records/${row.id}`)}>
            Details
          </button>
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row)}>
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Medical Records</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Record
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Patient</label>
          <select
            className="select"
            value={filters.patient_id || ''}
            onChange={(e) => updateFilters({ patient_id: e.target.value || undefined })}
          >
            <option value="">All Patients</option>
            {patients.map(patient => (
              <option key={patient.id} value={patient.id}>
                {patient.first_name} {patient.last_name}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Record Type</label>
          <div className="multi-select">
            {RECORD_TYPE_OPTIONS.map(type => (
              <label key={type} className="multi-select-option">
                <input
                  type="checkbox"
                  checked={selectedTypes.includes(type)}
                  onChange={(e) => handleTypeFilter(type, e.target.checked)}
                />
                {type.replace('_', ' ')}
              </label>
            ))}
          </div>
        </div>
        <button className="btn btn-secondary" onClick={() => loadData()}>
          Refresh
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <DataTable data={records} columns={columns} loading={loading} />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Add Medical Record</h2>
              <button onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Patient <span className="required">*</span></label>
                  <select
                    className="form-select"
                    required
                    value={createForm.patient_id}
                    onChange={(e) => setCreateForm({ ...createForm, patient_id: e.target.value })}
                  >
                    <option value="">Select Patient</option>
                    {patients.map(patient => (
                      <option key={patient.id} value={patient.id}>
                        {patient.first_name} {patient.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Clinician</label>
                  <select
                    className="form-select"
                    value={createForm.clinician_id || ''}
                    onChange={(e) => setCreateForm({ ...createForm, clinician_id: e.target.value || undefined })}
                  >
                    <option value="">Select Clinician</option>
                    {clinicians.map(clinician => (
                      <option key={clinician.id} value={clinician.id}>
                        {clinician.first_name} {clinician.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Record Type <span className="required">*</span></label>
                  <select
                    className="form-select"
                    required
                    value={createForm.record_type}
                    onChange={(e) => setCreateForm({ ...createForm, record_type: e.target.value as any })}
                  >
                    {RECORD_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Title <span className="required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.title}
                    onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Content <span className="required">*</span></label>
                  <textarea
                    className="form-textarea"
                    required
                    value={createForm.content}
                    onChange={(e) => setCreateForm({ ...createForm, content: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Severity</label>
                  <select
                    className="form-select"
                    value={createForm.severity || ''}
                    onChange={(e) => setCreateForm({ ...createForm, severity: e.target.value as any || undefined })}
                  >
                    <option value="">Select Severity</option>
                    {SEVERITY_OPTIONS.map(severity => (
                      <option key={severity} value={severity}>{severity}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Date Recorded <span className="required">*</span></label>
                  <input
                    type="date"
                    className="form-input"
                    required
                    value={createForm.date_recorded}
                    onChange={(e) => setCreateForm({ ...createForm, date_recorded: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}