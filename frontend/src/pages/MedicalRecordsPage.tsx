import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_medical_records, get_providers, get_patients, create_medical_record, update_medical_record } from '../api-client';
import type { MedicalRecordResponse, MedicalRecordRequest, MedicalRecordListParams, ProviderResponse, PatientResponse } from '../types';
import { VISIT_TYPE_OPTIONS } from '../types';

export default function MedicalRecordsPage() {
  const navigate = useNavigate();
  const [records, setRecords] = useState<MedicalRecordResponse[]>([]);
  const [providers, setProviders] = useState<ProviderResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<MedicalRecordListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingRecord, setEditingRecord] = useState<MedicalRecordResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<MedicalRecordRequest>({
    patient_id: '',
    provider_id: '',
    visit_date: '',
    visit_type: 'routine',
    chief_complaint: null,
    history_present_illness: null,
    physical_examination: null,
    assessment: null,
    plan: null,
    vital_signs: null,
    medications: null,
    allergies: null,
    diagnosis_codes: null,
  });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    loadRecords();
  }, [filters, page]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [providersRes, patientsRes] = await Promise.all([
        get_providers({ page_size: 100 }),
        get_patients({ page_size: 100 })
      ]);
      setProviders(providersRes.providers);
      setPatients(patientsRes.patients);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadRecords = async () => {
    try {
      const response = await get_medical_records({ ...filters, page, page_size: 20 });
      setRecords(response.records);
      setTotal(response.total);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleCreateRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const formData = {
        ...form,
        vital_signs: form.vital_signs && typeof form.vital_signs === 'string' ? JSON.parse(form.vital_signs) : form.vital_signs,
        medications: Array.isArray(form.medications) ? form.medications : (form.medications ? [form.medications] : null),
        allergies: Array.isArray(form.allergies) ? form.allergies : (form.allergies ? [form.allergies] : null),
        diagnosis_codes: Array.isArray(form.diagnosis_codes) ? form.diagnosis_codes : (form.diagnosis_codes ? [form.diagnosis_codes] : null),
      };
      const newRecord = await create_medical_record(formData);
      setRecords([newRecord, ...records.slice(0, 19)]);
      setTotal(total + 1);
      setShowCreateModal(false);
      resetForm();
      setToast('Medical record created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRecord) return;
    
    try {
      setSubmitting(true);
      const formData = {
        ...form,
        vital_signs: form.vital_signs && typeof form.vital_signs === 'string' ? JSON.parse(form.vital_signs) : form.vital_signs,
        medications: Array.isArray(form.medications) ? form.medications : (form.medications ? [form.medications] : null),
        allergies: Array.isArray(form.allergies) ? form.allergies : (form.allergies ? [form.allergies] : null),
        diagnosis_codes: Array.isArray(form.diagnosis_codes) ? form.diagnosis_codes : (form.diagnosis_codes ? [form.diagnosis_codes] : null),
      };
      const updatedRecord = await update_medical_record(editingRecord.id, formData);
      setRecords(records.map(r => r.id === editingRecord.id ? updatedRecord : r));
      setShowEditModal(false);
      setEditingRecord(null);
      resetForm();
      setToast('Medical record updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (record: MedicalRecordResponse) => {
    setEditingRecord(record);
    setForm({
      patient_id: record.patient_id,
      provider_id: record.provider_id,
      visit_date: record.visit_date,
      visit_type: record.visit_type,
      chief_complaint: record.chief_complaint,
      history_present_illness: record.history_present_illness,
      physical_examination: record.physical_examination,
      assessment: record.assessment,
      plan: record.plan,
      vital_signs: record.vital_signs,
      medications: record.medications && record.medications.length > 0 ? record.medications : null,
      allergies: record.allergies && record.allergies.length > 0 ? record.allergies : null,
      diagnosis_codes: record.diagnosis_codes && record.diagnosis_codes.length > 0 ? record.diagnosis_codes : null,
    });
    setShowEditModal(true);
  };

  const resetForm = () => {
    setForm({
      patient_id: '',
      provider_id: '',
      visit_date: '',
      visit_type: 'routine',
      chief_complaint: null,
      history_present_illness: null,
      physical_examination: null,
      assessment: null,
      plan: null,
      vital_signs: null,
      medications: null,
      allergies: null,
      diagnosis_codes: null,
    });
  };

  const columns: Column<MedicalRecordResponse>[] = [
    { key: 'visit_date', header: 'Visit Date' },
    { key: 'patient_name', header: 'Patient Name' },
    { key: 'provider_name', header: 'Provider Name' },
    { 
      key: 'visit_type',
      header: 'Visit Type',
      render: (value) => (
        <span className={`badge ${
          value === 'routine' ? 'badge-blue' :
          value === 'follow_up' ? 'badge-green' :
          value === 'urgent' ? 'badge-yellow' : 'badge-red'
        }`}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    { 
      key: 'chief_complaint',
      header: 'Chief Complaint',
      render: (value) => value ? String(value).substring(0, 50) + (String(value).length > 50 ? '...' : '') : ''
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, record) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn btn-sm btn-secondary"
            onClick={() => openEditModal(record)}
          >
            Edit
          </button>
          <button 
            className="btn btn-sm btn-primary"
            onClick={() => navigate(`/medical-records/${record.id}`)}
          >
            Details
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="filters">
        <div className="filter-group">
          <label className="form-label">Patient</label>
          <select 
            className="form-select"
            value={filters.patient_id || ''}
            onChange={(e) => setFilters({ ...filters, patient_id: e.target.value || undefined })}
          >
            <option value="">All patients</option>
            {patients.map(patient => (
              <option key={patient.id} value={patient.id}>
                {patient.first_name} {patient.last_name}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="form-label">Provider</label>
          <select 
            className="form-select"
            value={filters.provider_id || ''}
            onChange={(e) => setFilters({ ...filters, provider_id: e.target.value || undefined })}
          >
            <option value="">All providers</option>
            {providers.map(provider => (
              <option key={provider.id} value={provider.id}>
                {provider.title} {provider.first_name} {provider.last_name}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="form-label">Visit Type</label>
          <select 
            className="form-select"
            value={filters.visit_type || ''}
            onChange={(e) => setFilters({ ...filters, visit_type: e.target.value as any || undefined })}
          >
            <option value="">All types</option>
            {VISIT_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>
                {type.replace('_', ' ')}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="form-label">Date From</label>
          <input 
            type="date"
            className="form-input"
            value={filters.date_from || ''}
            onChange={(e) => setFilters({ ...filters, date_from: e.target.value || undefined })}
          />
        </div>
        <div className="filter-group">
          <label className="form-label">Date To</label>
          <input 
            type="date"
            className="form-input"
            value={filters.date_to || ''}
            onChange={(e) => setFilters({ ...filters, date_to: e.target.value || undefined })}
          />
        </div>
        <div style={{ marginLeft: 'auto' }}>
          <button 
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + New Record
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Medical Records</h2>
        </div>
        <div className="card-body">
          <DataTable 
            data={records}
            columns={columns}
            loading={loading}
            emptyMessage="No medical records found"
          />
          
          {total > 20 && (
            <div className="pagination">
              <div className="pagination-info">
                Showing {((page - 1) * 20) + 1} to {Math.min(page * 20, total)} of {total} records
              </div>
              <div className="pagination-controls">
                <button 
                  className="btn btn-secondary btn-sm"
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                >
                  Previous
                </button>
                <button 
                  className="btn btn-secondary btn-sm"
                  disabled={page * 20 >= total}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {error && <div className="error">Error: {error}</div>}

      {(showCreateModal || showEditModal) && (
        <div className="modal-overlay" onClick={() => {
          setShowCreateModal(false);
          setShowEditModal(false);
          setEditingRecord(null);
        }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {showCreateModal ? 'New Medical Record' : 'Edit Medical Record'}
              </h3>
              <button 
                className="modal-close" 
                onClick={() => {
                  setShowCreateModal(false);
                  setShowEditModal(false);
                  setEditingRecord(null);
                }}
              >
                ×
              </button>
            </div>
            <form onSubmit={showCreateModal ? handleCreateRecord : handleEditRecord}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Patient *</label>
                  <select 
                    className="form-select"
                    value={form.patient_id}
                    onChange={(e) => setForm({ ...form, patient_id: e.target.value })}
                    required
                  >
                    <option value="">Select patient</option>
                    {patients.map(patient => (
                      <option key={patient.id} value={patient.id}>
                        {patient.first_name} {patient.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Provider *</label>
                  <select 
                    className="form-select"
                    value={form.provider_id}
                    onChange={(e) => setForm({ ...form, provider_id: e.target.value })}
                    required
                  >
                    <option value="">Select provider</option>
                    {providers.map(provider => (
                      <option key={provider.id} value={provider.id}>
                        {provider.title} {provider.first_name} {provider.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Visit Date *</label>
                  <input 
                    type="date"
                    className="form-input"
                    value={form.visit_date}
                    onChange={(e) => setForm({ ...form, visit_date: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Visit Type *</label>
                  <select 
                    className="form-select"
                    value={form.visit_type}
                    onChange={(e) => setForm({ ...form, visit_type: e.target.value as any })}
                    required
                  >
                    {VISIT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>
                        {type.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Chief Complaint</label>
                  <textarea 
                    className="form-textarea"
                    value={form.chief_complaint || ''}
                    onChange={(e) => setForm({ ...form, chief_complaint: e.target.value || null })}
                    placeholder="Patient's primary concern..."
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">History of Present Illness</label>
                  <textarea 
                    className="form-textarea"
                    value={form.history_present_illness || ''}
                    onChange={(e) => setForm({ ...form, history_present_illness: e.target.value || null })}
                    placeholder="Detailed history..."
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Physical Examination</label>
                  <textarea 
                    className="form-textarea"
                    value={form.physical_examination || ''}
                    onChange={(e) => setForm({ ...form, physical_examination: e.target.value || null })}
                    placeholder="Physical exam findings..."
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Assessment</label>
                  <textarea 
                    className="form-textarea"
                    value={form.assessment || ''}
                    onChange={(e) => setForm({ ...form, assessment: e.target.value || null })}
                    placeholder="Clinical assessment..."
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Plan</label>
                  <textarea 
                    className="form-textarea"
                    value={form.plan || ''}
                    onChange={(e) => setForm({ ...form, plan: e.target.value || null })}
                    placeholder="Treatment plan..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowCreateModal(false);
                    setShowEditModal(false);
                    setEditingRecord(null);
                  }}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Saving...' : (showCreateModal ? 'Create Record' : 'Update Record')}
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