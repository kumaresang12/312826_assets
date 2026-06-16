import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_patient, update_patient, verify_patient_eligibility, list_insurance_payers } from '../api-client';
import { GENDER_OPTIONS } from '../types';
import type { PatientResponse, PatientUpdate, EligibilityResponse, InsurancePayerResponse } from '../types';
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US');
const formatCurrency = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
const PatientDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<PatientResponse | null>(null);
  const [payers, setPayers] = useState<InsurancePayerResponse[]>([]);
  const [eligibility, setEligibility] = useState<EligibilityResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<PatientUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [patientRes, payersRes] = await Promise.all([
        get_patient(id),
        list_insurance_payers({ page_size: 100 })
      ]);
      setPatient(patientRes);
      setPayers(payersRes.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEditModal = () => {
    if (!patient) return;
    setForm({
      first_name: patient.first_name,
      last_name: patient.last_name,
      date_of_birth: patient.date_of_birth,
      gender: patient.gender,
      ssn_last_four: patient.ssn_last_four || undefined,
      phone: patient.phone || undefined,
      email: patient.email || undefined,
      address: patient.address || undefined,
      insurance_payer_id: patient.insurance_payer_id || undefined,
      insurance_member_id: patient.insurance_member_id || undefined,
      insurance_group_number: patient.insurance_group_number || undefined
    });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSubmitting(true);
    try {
      await update_patient(id, form);
      setToast({ type: 'success', message: 'Patient updated successfully' });
      setModalOpen(false);
      loadData();
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const handleVerifyEligibility = async () => {
    if (!id) return;
    setVerifying(true);
    try {
      const result = await verify_patient_eligibility(id);
      setEligibility(result);
      setToast({ type: 'success', message: 'Eligibility verified successfully' });
      loadData();
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setVerifying(false);
    }
  };
  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!patient) return <div className="error-message">Patient not found</div>;
  return (
    <div className="detail-page">
      <button className="back-btn" onClick={() => navigate(-1)}>
        <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
        Back to Patients
      </button>
      <div className="detail-header">
        <div className="detail-title-group">
          <h1 className="page-title">{patient.first_name} {patient.last_name}</h1>
          <span className={`pill ${patient.insurance_status}`}>{patient.insurance_status}</span>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={handleVerifyEligibility} disabled={verifying}>
            {verifying ? 'Verifying...' : 'Verify Eligibility'}
          </button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit Patient</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '16px' }}>Patient Information</h3>
          <div className="detail-row"><span className="detail-label">MRN</span><span className="detail-value">{patient.mrn}</span></div>
          <div className="detail-row"><span className="detail-label">Date of Birth</span><span className="detail-value">{formatDate(patient.date_of_birth)}</span></div>
          <div className="detail-row"><span className="detail-label">Gender</span><span className="detail-value" style={{ textTransform: 'capitalize' }}>{patient.gender}</span></div>
          <div className="detail-row"><span className="detail-label">SSN (last 4)</span><span className="detail-value">{patient.ssn_last_four || '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{patient.phone || '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{patient.email || '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Address</span><span className="detail-value">{patient.address || '—'}</span></div>
        </div>
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '16px' }}>Insurance Information</h3>
          <div className="detail-row"><span className="detail-label">Payer</span><span className="detail-value">{patient.insurance_payer_name || '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Member ID</span><span className="detail-value">{patient.insurance_member_id || '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Group Number</span><span className="detail-value">{patient.insurance_group_number || '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><span className={`pill ${patient.insurance_status}`}>{patient.insurance_status}</span></span></div>
          <div className="detail-row"><span className="detail-label">Last Verified</span><span className="detail-value">{patient.eligibility_verified_at ? formatDate(patient.eligibility_verified_at) : '—'}</span></div>
        </div>
      </div>
      {eligibility && (
        <div className="eligibility-card">
          <h3 className="card-title" style={{ marginBottom: '20px' }}>Eligibility Verification Result</h3>
          <div className="eligibility-grid">
            <div className="eligibility-item">
              <div className="eligibility-label">Eligible</div>
              <div className="eligibility-value">{eligibility.is_eligible ? 'Yes' : 'No'}</div>
            </div>
            <div className="eligibility-item">
              <div className="eligibility-label">Coverage Status</div>
              <div className="eligibility-value" style={{ textTransform: 'capitalize' }}>{eligibility.coverage_status}</div>
            </div>
            <div className="eligibility-item">
              <div className="eligibility-label">Coverage Start</div>
              <div className="eligibility-value">{formatDate(eligibility.coverage_start_date)}</div>
            </div>
            <div className="eligibility-item">
              <div className="eligibility-label">Coverage End</div>
              <div className="eligibility-value">{eligibility.coverage_end_date ? formatDate(eligibility.coverage_end_date) : 'Ongoing'}</div>
            </div>
            <div className="eligibility-item">
              <div className="eligibility-label">Copay</div>
              <div className="eligibility-value">{formatCurrency(eligibility.copay_amount)}</div>
            </div>
            <div className="eligibility-item">
              <div className="eligibility-label">Deductible Remaining</div>
              <div className="eligibility-value">{formatCurrency(eligibility.deductible_remaining)}</div>
            </div>
            <div className="eligibility-item">
              <div className="eligibility-label">Out-of-Pocket Max Remaining</div>
              <div className="eligibility-value">{formatCurrency(eligibility.out_of_pocket_max_remaining)}</div>
            </div>
            <div className="eligibility-item">
              <div className="eligibility-label">Payer Response Code</div>
              <div className="eligibility-value">{eligibility.payer_response_code}</div>
            </div>
          </div>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Patient</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>
                <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input type="text" className="form-input" value={form.first_name || ''} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input type="text" className="form-input" value={form.last_name || ''} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth</label>
                    <input type="date" className="form-input" value={form.date_of_birth || ''} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Gender</label>
                    <select className="form-select" value={form.gender || ''} onChange={e => setForm(f => ({ ...f, gender: e.target.value as PatientUpdate['gender'] }))}>
                      {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">SSN (last 4)</label>
                    <input type="text" className="form-input" value={form.ssn_last_four || ''} onChange={e => setForm(f => ({ ...f, ssn_last_four: e.target.value }))} maxLength={4} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input type="tel" className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Email</label>
                    <input type="email" className="form-input" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Address</label>
                    <textarea className="form-textarea" value={form.address || ''} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Insurance Payer</label>
                    <select className="form-select" value={form.insurance_payer_id || ''} onChange={e => setForm(f => ({ ...f, insurance_payer_id: e.target.value || undefined }))}>
                      <option value="">Select Payer</option>
                      {payers.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Member ID</label>
                    <input type="text" className="form-input" value={form.insurance_member_id || ''} onChange={e => setForm(f => ({ ...f, insurance_member_id: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Group Number</label>
                    <input type="text" className="form-input" value={form.insurance_group_number || ''} onChange={e => setForm(f => ({ ...f, insurance_group_number: e.target.value }))} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save Changes'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
};
export default PatientDetailPage;