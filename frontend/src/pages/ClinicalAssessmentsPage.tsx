import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import type { ClinicalAssessmentResponse, ClinicalAssessmentRequest, ClinicalAssessmentListParams, PatientResponse, AssessmentType, MobilityStatus } from '../types';
import { get_clinical_assessments, create_clinical_assessment, update_clinical_assessment, get_patients } from '../api-client';
import { ASSESSMENT_TYPE_OPTIONS, MOBILITY_STATUS_OPTIONS } from '../types';

export default function ClinicalAssessmentsPage() {
  const [assessments, setAssessments] = useState<ClinicalAssessmentResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingAssessment, setEditingAssessment] = useState<ClinicalAssessmentResponse | null>(null);
  const [filters, setFilters] = useState<ClinicalAssessmentListParams>({});
  const [form, setForm] = useState<ClinicalAssessmentRequest>({
    patient_id: '',
    admission_id: null,
    assessment_type: 'initial',
    temperature: null,
    heart_rate: null,
    blood_pressure_systolic: null,
    blood_pressure_diastolic: null,
    respiratory_rate: null,
    oxygen_saturation: null,
    allergies: null,
    no_known_allergies: false,
    current_medications: null,
    medical_history: null,
    language_needs: null,
    mobility_status: null,
    fall_risk_score: null,
    assessment_notes: null,
  });

  const loadAssessments = async (params: ClinicalAssessmentListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_clinical_assessments(params);
      setAssessments(response.assessments);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadPatients = async () => {
    try {
      const response = await get_patients({ page_size: 100 });
      setPatients(response.patients);
    } catch (err) {
      console.error('Failed to load patients:', err);
    }
  };

  useEffect(() => {
    loadAssessments(filters);
  }, [filters]);

  useEffect(() => {
    loadPatients();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreate = () => {
    setEditingAssessment(null);
    setForm({
      patient_id: '',
      admission_id: null,
      assessment_type: 'initial',
      temperature: null,
      heart_rate: null,
      blood_pressure_systolic: null,
      blood_pressure_diastolic: null,
      respiratory_rate: null,
      oxygen_saturation: null,
      allergies: null,
      no_known_allergies: false,
      current_medications: null,
      medical_history: null,
      language_needs: null,
      mobility_status: null,
      fall_risk_score: null,
      assessment_notes: null,
    });
    setShowModal(true);
  };

  const handleEdit = (assessment: ClinicalAssessmentResponse) => {
    setEditingAssessment(assessment);
    setForm({
      patient_id: assessment.patient_id,
      admission_id: assessment.admission_id,
      assessment_type: assessment.assessment_type,
      temperature: assessment.temperature,
      heart_rate: assessment.heart_rate,
      blood_pressure_systolic: assessment.blood_pressure_systolic,
      blood_pressure_diastolic: assessment.blood_pressure_diastolic,
      respiratory_rate: assessment.respiratory_rate,
      oxygen_saturation: assessment.oxygen_saturation,
      allergies: assessment.allergies,
      no_known_allergies: assessment.no_known_allergies,
      current_medications: assessment.current_medications,
      medical_history: assessment.medical_history,
      language_needs: assessment.language_needs,
      mobility_status: assessment.mobility_status,
      fall_risk_score: assessment.fall_risk_score,
      assessment_notes: assessment.assessment_notes,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingAssessment) {
        const updated = await update_clinical_assessment(editingAssessment.id, form);
        setAssessments(assessments.map(a => a.id === updated.id ? updated : a));
        setToast('Assessment updated successfully');
      } else {
        const created = await create_clinical_assessment(form);
        setAssessments([created, ...assessments]);
        setToast('Assessment created successfully');
      }
      setShowModal(false);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const getTypeBadgeClass = (type: string) => {
    switch (type) {
      case 'initial': return 'badge-info';
      case 'ongoing': return 'badge-warning';
      case 'discharge': return 'badge-secondary';
      default: return 'badge-secondary';
    }
  };

  const columns: Column<ClinicalAssessmentResponse>[] = [
    {
      key: 'assessment_date',
      header: 'Assessment Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    { key: 'patient_name', header: 'Patient' },
    {
      key: 'assessment_type',
      header: 'Type',
      render: (value) => (
        <span className={`badge ${getTypeBadgeClass(String(value))}`}>
          {String(value)}
        </span>
      )
    },
    { 
      key: 'temperature', 
      header: 'Temp',
      render: (value) => value ? `${value}°F` : '-'
    },
    { 
      key: 'heart_rate', 
      header: 'HR',
      render: (value) => value ? `${value} bpm` : '-'
    },
    {
      key: 'blood_pressure_systolic',
      header: 'BP',
      render: (_, row) => {
        if (row.blood_pressure_systolic && row.blood_pressure_diastolic) {
          return `${row.blood_pressure_systolic}/${row.blood_pressure_diastolic}`;
        }
        return '-';
      }
    },
    { key: 'assessed_by', header: 'Assessed By' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => handleEdit(row)}>
            ✏️
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Clinical Assessments</h1>
        <div className="actions">
          <button className="btn btn-primary" onClick={handleCreate}>
            + New Assessment
          </button>
          <button className="icon-btn" onClick={() => loadAssessments(filters)}>
            🔄
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="form-group">
          <select
            className="form-select"
            value={filters.assessment_type || ''}
            onChange={(e) => setFilters({ ...filters, assessment_type: (e.target.value as AssessmentType) || undefined })}
          >
            <option value="">All Types</option>
            {ASSESSMENT_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="card">
        <DataTable 
          data={assessments}
          columns={columns}
          loading={loading}
          error={error}
          emptyMessage="No assessments found"
        />
      </div>

      {showModal && (
        <div className="modal">
          <div className="modal-content" style={{ maxWidth: '800px' }}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingAssessment ? 'Edit Assessment' : 'New Clinical Assessment'}
              </h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid form-grid-2">
                  <div className="form-group">
                    <label className="form-label">Patient *</label>
                    <select
                      className="form-select"
                      value={form.patient_id}
                      onChange={(e) => setForm({ ...form, patient_id: e.target.value })}
                      required
                    >
                      <option value="">Select Patient</option>
                      {patients.map(patient => (
                        <option key={patient.id} value={patient.id}>
                          {patient.first_name} {patient.last_name} ({patient.mrn})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Assessment Type *</label>
                    <select
                      className="form-select"
                      value={form.assessment_type}
                      onChange={(e) => setForm({ ...form, assessment_type: e.target.value as any })}
                      required
                    >
                      {ASSESSMENT_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>
                          {type.charAt(0).toUpperCase() + type.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <h4>Vital Signs</h4>
                <div className="form-grid form-grid-2">
                  <div className="form-group">
                    <label className="form-label">Temperature (°F)</label>
                    <input
                      type="number"
                      step="0.1"
                      className="form-input"
                      value={form.temperature || ''}
                      onChange={(e) => setForm({ ...form, temperature: e.target.value ? Number(e.target.value) : null })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Heart Rate (bpm)</label>
                    <input
                      type="number"
                      className="form-input"
                      value={form.heart_rate || ''}
                      onChange={(e) => setForm({ ...form, heart_rate: e.target.value ? Number(e.target.value) : null })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">BP Systolic</label>
                    <input
                      type="number"
                      className="form-input"
                      value={form.blood_pressure_systolic || ''}
                      onChange={(e) => setForm({ ...form, blood_pressure_systolic: e.target.value ? Number(e.target.value) : null })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">BP Diastolic</label>
                    <input
                      type="number"
                      className="form-input"
                      value={form.blood_pressure_diastolic || ''}
                      onChange={(e) => setForm({ ...form, blood_pressure_diastolic: e.target.value ? Number(e.target.value) : null })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Respiratory Rate</label>
                    <input
                      type="number"
                      className="form-input"
                      value={form.respiratory_rate || ''}
                      onChange={(e) => setForm({ ...form, respiratory_rate: e.target.value ? Number(e.target.value) : null })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Oxygen Saturation (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      className="form-input"
                      value={form.oxygen_saturation || ''}
                      onChange={(e) => setForm({ ...form, oxygen_saturation: e.target.value ? Number(e.target.value) : null })}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">
                    <input
                      type="checkbox"
                      checked={form.no_known_allergies}
                      onChange={(e) => setForm({ ...form, no_known_allergies: e.target.checked })}
                    />
                    No Known Allergies
                  </label>
                </div>

                <div className="form-grid form-grid-2">
                  <div className="form-group">
                    <label className="form-label">Mobility Status</label>
                    <select
                      className="form-select"
                      value={form.mobility_status || ''}
                      onChange={(e) => setForm({ ...form, mobility_status: (e.target.value as MobilityStatus) || null })}
                    >
                      <option value="">Select Status</option>
                      {MOBILITY_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>
                          {status.replace('_', ' ').toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Fall Risk Score (0-10)</label>
                    <input
                      type="number"
                      min="0"
                      max="10"
                      className="form-input"
                      value={form.fall_risk_score || ''}
                      onChange={(e) => setForm({ ...form, fall_risk_score: e.target.value ? Number(e.target.value) : null })}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Medical History</label>
                  <textarea
                    className="form-textarea"
                    value={form.medical_history || ''}
                    onChange={(e) => setForm({ ...form, medical_history: e.target.value || null })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Assessment Notes</label>
                  <textarea
                    className="form-textarea"
                    value={form.assessment_notes || ''}
                    onChange={(e) => setForm({ ...form, assessment_notes: e.target.value || null })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingAssessment ? 'Update' : 'Create'}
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