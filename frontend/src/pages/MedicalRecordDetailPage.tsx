import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_medical_record, update_medical_record, get_providers, get_patients } from '../api-client';
import type { MedicalRecordResponse, MedicalRecordRequest, ProviderResponse, PatientResponse } from '../types';
import { VISIT_TYPE_OPTIONS } from '../types';

export default function MedicalRecordDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [record, setRecord] = useState<MedicalRecordResponse | null>(null);
  const [providers, setProviders] = useState<ProviderResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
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
    if (id) {
      loadData(id);
    }
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadData = async (recordId: string) => {
    try {
      setLoading(true);
      const [recordRes, providersRes, patientsRes] = await Promise.all([
        get_medical_record(recordId),
        get_providers({ page_size: 100 }),
        get_patients({ page_size: 100 })
      ]);
      setRecord(recordRes);
      setProviders(providersRes.providers);
      setPatients(patientsRes.patients);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const openEditModal = () => {
    if (!record) return;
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

  const handleEditRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!record) return;
    
    try {
      setSubmitting(true);
      const formData = {
        ...form,
        vital_signs: form.vital_signs && typeof form.vital_signs === 'string' ? JSON.parse(form.vital_signs) : form.vital_signs,
        medications: Array.isArray(form.medications) ? form.medications : (form.medications ? [form.medications] : null),
        allergies: Array.isArray(form.allergies) ? form.allergies : (form.allergies ? [form.allergies] : null),
        diagnosis_codes: Array.isArray(form.diagnosis_codes) ? form.diagnosis_codes : (form.diagnosis_codes ? [form.diagnosis_codes] : null),
      };
      const updatedRecord = await update_medical_record(record.id, formData);
      setRecord(updatedRecord);
      setShowEditModal(false);
      setToast('Medical record updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="loading">Loading medical record...</div>;
  if (error) return <div className="error">Error: {error}</div>;
  if (!record) return <div className="error">Medical record not found</div>;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem' }}>
        <h1>Medical Record Details</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button 
            className="btn btn-secondary"
            onClick={() => navigate(-1)}
          >
            Back
          </button>
          <button 
            className="btn btn-primary"
            onClick={openEditModal}
          >
            Edit
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Visit Information</h2>
        </div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Visit Date</div>
              <div className="detail-value">{record.visit_date}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Patient</div>
              <div className="detail-value">{record.patient_name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Provider</div>
              <div className="detail-value">{record.provider_name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Visit Type</div>
              <div className="detail-value">
                <span className={`badge ${
                  record.visit_type === 'routine' ? 'badge-blue' :
                  record.visit_type === 'follow_up' ? 'badge-green' :
                  record.visit_type === 'urgent' ? 'badge-yellow' : 'badge-red'
                }`}>
                  {record.visit_type.replace('_', ' ')}
                </span>
              </div>
            </div>
            {record.chief_complaint && (
              <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                <div className="detail-label">Chief Complaint</div>
                <div className="detail-value">{record.chief_complaint}</div>
              </div>
            )}
            {record.history_present_illness && (
              <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                <div className="detail-label">History of Present Illness</div>
                <div className="detail-value">{record.history_present_illness}</div>
              </div>
            )}
            {record.physical_examination && (
              <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                <div className="detail-label">Physical Examination</div>
                <div className="detail-value">{record.physical_examination}</div>
              </div>
            )}
            {record.assessment && (
              <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                <div className="detail-label">Assessment</div>
                <div className="detail-value">{record.assessment}</div>
              </div>
            )}
            {record.plan && (
              <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                <div className="detail-label">Plan</div>
                <div className="detail-value">{record.plan}</div>
              </div>
            )}
            {record.vital_signs && (
              <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                <div className="detail-label">Vital Signs</div>
                <div className="detail-value">
                  <pre style={{ fontSize: '0.875rem', whiteSpace: 'pre-wrap' }}>
                    {JSON.stringify(record.vital_signs, null, 2)}
                  </pre>
                </div>
              </div>
            )}
            {record.medications && record.medications.length > 0 && (
              <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                <div className="detail-label">Medications</div>
                <div className="detail-value">
                  <ul style={{ margin: 0, paddingLeft: '1rem' }}>
                    {record.medications.map((med, index) => (
                      <li key={index}>{med}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
            {record.allergies && record.allergies.length > 0 && (
              <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                <div className="detail-label">Allergies</div>
                <div className="detail-value">
                  <ul style={{ margin: 0, paddingLeft: '1rem' }}>
                    {record.allergies.map((allergy, index) => (
                      <li key={index}>{allergy}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
            {record.diagnosis_codes && record.diagnosis_codes.length > 0 && (
              <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                <div className="detail-label">Diagnosis Codes</div>
                <div className="detail-value">
                  <ul style={{ margin: 0, paddingLeft: '1rem' }}>
                    {record.diagnosis_codes.map((code, index) => (
                      <li key={index}>{code}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">
                {new Date(record.created_at).toLocaleDateString()}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Last Updated</div>
              <div className="detail-value">
                {new Date(record.updated_at).toLocaleDateString()}
              </div>
            </div>
          </div>
        </div>
      </div>

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Medical Record</h3>
              <button 
                className="modal-close" 
                onClick={() => setShowEditModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleEditRecord}>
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
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Updating...' : 'Update Record'}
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