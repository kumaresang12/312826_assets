import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_patient, update_patient, verify_patient_eligibility } from '../api-client';
import type { Patient, PatientUpdate, InsuranceStatus } from '../types';

export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<PatientUpdate>({});
  const [saving, setSaving] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_patient(id);
      setPatient(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const formatDate = (date: string) => {
    const d = new Date(date);
    return `${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getDate().toString().padStart(2, '0')}/${d.getFullYear()}`;
  };

  const formatDateTime = (date: string) => {
    const d = new Date(date);
    return `${formatDate(date)} ${d.toLocaleTimeString()}`;
  };

  const getStatusPill = (status?: InsuranceStatus) => {
    const colors: Record<InsuranceStatus, string> = {
      verified: 'green',
      pending: 'yellow',
      expired: 'red',
      uninsured: 'gray',
    };
    return <span className={`pill ${colors[status || 'uninsured']}`}>{status || 'uninsured'}</span>;
  };

  const openEditModal = () => {
    if (!patient) return;
    setForm({
      first_name: patient.first_name,
      last_name: patient.last_name,
      phone: patient.phone,
      email: patient.email,
      address: patient.address,
      insurance_payer_id: patient.insurance_payer_id,
      insurance_payer_name: patient.insurance_payer_name,
      insurance_member_id: patient.insurance_member_id,
      insurance_group_number: patient.insurance_group_number,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patient) return;
    setSaving(true);
    try {
      await update_patient(patient.id, form);
      showToast('Patient updated successfully', 'success');
      setShowModal(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleVerify = async () => {
    if (!patient) return;
    setVerifying(true);
    try {
      const result = await verify_patient_eligibility(patient.id);
      showToast(`Eligibility verified: ${result.coverage_active ? 'Active' : 'Inactive'}`, 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setVerifying(false);
    }
  };

  if (loading) {
    return <div className="loading-spinner"><div className="spinner"></div></div>;
  }

  if (error || !patient) {
    return (
      <div className="empty-state">
        <div className="empty-icon">⚠️</div>
        <div className="empty-title">Error loading patient</div>
        <div className="empty-text">{error}</div>
        <button className="btn btn-primary" onClick={() => navigate('/patients')}>Back to Patients</button>
      </div>
    );
  }

  return (
    <div>
      <div className="detail-header">
        <div className="detail-title-section">
          <button className="back-btn" onClick={() => navigate(-1)}>←</button>
          <div className="detail-info">
            <h1>{patient.first_name} {patient.last_name}</h1>
            <div className="detail-meta">
              <span>MRN: {patient.mrn}</span>
              {getStatusPill(patient.insurance_status)}
            </div>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={handleVerify} disabled={verifying}>
            {verifying ? '⏳ Verifying...' : '✓ Verify Eligibility'}
          </button>
          <button className="btn btn-primary" onClick={openEditModal}>✏️ Edit</button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-section">
          <h3 className="detail-section-title">Personal Information</h3>
          <div className="detail-row">
            <span className="detail-label">Full Name</span>
            <span className="detail-value">{patient.first_name} {patient.last_name}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Date of Birth</span>
            <span className="detail-value">{formatDate(patient.date_of_birth)}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Gender</span>
            <span className="detail-value">{patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1)}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">SSN (Last 4)</span>
            <span className="detail-value">{patient.ssn_last_four || '—'}</span>
          </div>
        </div>

        <div className="detail-section">
          <h3 className="detail-section-title">Contact Information</h3>
          <div className="detail-row">
            <span className="detail-label">Phone</span>
            <span className="detail-value">{patient.phone || '—'}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Email</span>
            <span className="detail-value">{patient.email || '—'}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Address</span>
            <span className="detail-value">{patient.address || '—'}</span>
          </div>
        </div>

        <div className="detail-section">
          <h3 className="detail-section-title">Insurance Information</h3>
          <div className="detail-row">
            <span className="detail-label">Status</span>
            <span className="detail-value">{getStatusPill(patient.insurance_status)}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Payer ID</span>
            <span className="detail-value">{patient.insurance_payer_id || '—'}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Payer Name</span>
            <span className="detail-value">{patient.insurance_payer_name || '—'}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Member ID</span>
            <span className="detail-value">{patient.insurance_member_id || '—'}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Group Number</span>
            <span className="detail-value">{patient.insurance_group_number || '—'}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Last Verified</span>
            <span className="detail-value">{patient.eligibility_verified_at ? formatDateTime(patient.eligibility_verified_at) : 'Never'}</span>
          </div>
        </div>

        <div className="detail-section">
          <h3 className="detail-section-title">Record Info</h3>
          <div className="detail-row">
            <span className="detail-label">MRN</span>
            <span className="detail-value">{patient.mrn}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Created</span>
            <span className="detail-value">{formatDateTime(patient.created_at)}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Updated</span>
            <span className="detail-value">{formatDateTime(patient.updated_at)}</span>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 24 }}>
        <button className="btn btn-secondary" onClick={() => navigate(`/claims?patient_id=${patient.id}`)}>
          📋 View Claims for this Patient
        </button>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Patient</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.first_name || ''}
                      onChange={(e) => setForm((f) => ({ ...f, first_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.last_name || ''}
                      onChange={(e) => setForm((f) => ({ ...f, last_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={form.phone || ''}
                      onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="form-input"
                      value={form.email || ''}
                      onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Address</label>
                    <textarea
                      className="form-input"
                      value={form.address || ''}
                      onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Insurance Payer ID</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.insurance_payer_id || ''}
                      onChange={(e) => setForm((f) => ({ ...f, insurance_payer_id: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Insurance Payer Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.insurance_payer_name || ''}
                      onChange={(e) => setForm((f) => ({ ...f, insurance_payer_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Member ID</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.insurance_member_id || ''}
                      onChange={(e) => setForm((f) => ({ ...f, insurance_member_id: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Group Number</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.insurance_group_number || ''}
                      onChange={(e) => setForm((f) => ({ ...f, insurance_group_number: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.type}`}>
          <span className="toast-message">{toast.message}</span>
          <button className="toast-close" onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}