import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_patient, update_patient, verify_patient_eligibility, list_claims } from '../api-client';
import type { PatientResponse, PatientUpdate, EligibilityResponse, ClaimResponse, Gender, InsurancePlanType, InsuranceStatus } from '../types';
import { GENDER_OPTIONS, INSURANCE_PLAN_TYPE_OPTIONS, INSURANCE_STATUS_OPTIONS } from '../types';
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US');
const formatDateTime = (d: string) => new Date(d).toLocaleString('en-US');
const formatCurrency = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<PatientResponse | null>(null);
  const [claims, setClaims] = useState<ClaimResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const [form, setForm] = useState<PatientUpdate>({});
  const [verifyForm, setVerifyForm] = useState({ service_date: new Date().toISOString().split('T')[0], service_type_code: '' });
  const [eligibility, setEligibility] = useState<EligibilityResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [p, c] = await Promise.all([get_patient(id), list_claims({ patient_id: id })]);
        setPatient(p);
        setClaims(c.items);
      } catch (e) {
        setToast({ type: 'error', message: (e as Error).message });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 5000); return () => clearTimeout(t); } }, [toast]);
  const openEditModal = () => {
    if (!patient) return;
    setForm({
      first_name: patient.first_name, last_name: patient.last_name, middle_name: patient.middle_name,
      phone: patient.phone, email: patient.email, address_line1: patient.address_line1, address_line2: patient.address_line2,
      city: patient.city, state: patient.state, zip_code: patient.zip_code,
      insurance_payer_name: patient.insurance_payer_name, insurance_payer_id: patient.insurance_payer_id,
      insurance_member_id: patient.insurance_member_id, insurance_group_number: patient.insurance_group_number,
      insurance_plan_type: patient.insurance_plan_type, insurance_status: patient.insurance_status
    });
    setEditModalOpen(true);
  };
  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_patient(id, form);
      setPatient(updated);
      setEditModalOpen(false);
      setToast({ type: 'success', message: 'Patient updated successfully' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSubmitting(true);
    try {
      const res = await verify_patient_eligibility(id, { service_date: verifyForm.service_date, service_type_code: verifyForm.service_type_code || undefined });
      setEligibility(res);
      setToast({ type: 'success', message: res.is_eligible ? 'Patient is eligible for coverage' : 'Patient is NOT eligible' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const getStatusPill = (status?: InsuranceStatus) => {
    const map: Record<string, string> = { verified: 'pill-success', pending: 'pill-warning', expired: 'pill-danger', uninsured: 'pill-gray' };
    return status ? <span className={`pill ${map[status] || 'pill-gray'}`}>{status}</span> : <span className="pill pill-gray">N/A</span>;
  };
  const getClaimStatusPill = (status: string) => {
    const map: Record<string, string> = { draft: 'pill-gray', submitted: 'pill-blue', accepted: 'pill-cyan', rejected: 'pill-danger', paid: 'pill-success', denied: 'pill-danger', appealed: 'pill-orange' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status}</span>;
  };
  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', padding: '60px' }}><div className="loading-spinner" /></div>;
  }
  if (!patient) {
    return <div className="empty-state"><div className="empty-state-title">Patient not found</div><button className="btn btn-primary" onClick={() => navigate('/patients')}>Back to Patients</button></div>;
  }
  return (
    <div>
      {toast && <div className="toast-container"><div className={`toast toast-${toast.type}`}>{toast.message}</div></div>}
      <div className="detail-header">
        <div className="detail-title-row">
          <button className="btn btn-icon" onClick={() => navigate(-1)}>←</button>
          <h2 className="detail-title">{patient.last_name}, {patient.first_name}</h2>
          {getStatusPill(patient.insurance_status)}
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => setVerifyModalOpen(true)}>Verify Eligibility</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit Patient</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <div className="detail-section-title">Patient Information</div>
          <div className="detail-row"><span className="detail-label">MRN</span><span className="detail-value">{patient.mrn}</span></div>
          <div className="detail-row"><span className="detail-label">Full Name</span><span className="detail-value">{patient.first_name} {patient.middle_name || ''} {patient.last_name}</span></div>
          <div className="detail-row"><span className="detail-label">Date of Birth</span><span className="detail-value">{formatDate(patient.date_of_birth)}</span></div>
          <div className="detail-row"><span className="detail-label">Gender</span><span className="detail-value">{patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1)}</span></div>
          <div className="detail-row"><span className="detail-label">SSN Last 4</span><span className="detail-value">{patient.ssn_last_four || '—'}</span></div>
        </div>
        <div className="detail-section">
          <div className="detail-section-title">Contact Information</div>
          <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{patient.phone || '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{patient.email || '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Address</span><span className="detail-value">{patient.address_line1 || '—'}{patient.address_line2 ? `, ${patient.address_line2}` : ''}</span></div>
          <div className="detail-row"><span className="detail-label">City, State, Zip</span><span className="detail-value">{patient.city || '—'}, {patient.state || '—'} {patient.zip_code || ''}</span></div>
        </div>
        <div className="detail-section">
          <div className="detail-section-title">Insurance Information</div>
          <div className="detail-row"><span className="detail-label">Payer Name</span><span className="detail-value">{patient.insurance_payer_name || '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Payer ID</span><span className="detail-value">{patient.insurance_payer_id || '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Member ID</span><span className="detail-value">{patient.insurance_member_id || '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Group Number</span><span className="detail-value">{patient.insurance_group_number || '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Plan Type</span><span className="detail-value">{patient.insurance_plan_type?.toUpperCase() || '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Last Verified</span><span className="detail-value">{patient.last_eligibility_check ? formatDateTime(patient.last_eligibility_check) : '—'}</span></div>
        </div>
        {eligibility && (
          <div className="detail-section">
            <div className="detail-section-title">Latest Eligibility Check</div>
            <div className="detail-row"><span className="detail-label">Eligible</span><span className="detail-value">{eligibility.is_eligible ? <span className="pill pill-success">Yes</span> : <span className="pill pill-danger">No</span>}</span></div>
            <div className="detail-row"><span className="detail-label">Coverage Status</span><span className="detail-value">{eligibility.coverage_status}</span></div>
            <div className="detail-row"><span className="detail-label">Effective Date</span><span className="detail-value">{formatDate(eligibility.effective_date)}</span></div>
            <div className="detail-row"><span className="detail-label">Copay</span><span className="detail-value">{formatCurrency(eligibility.copay_amount)}</span></div>
            <div className="detail-row"><span className="detail-label">Deductible Remaining</span><span className="detail-value">{formatCurrency(eligibility.deductible_remaining)}</span></div>
            <div className="detail-row"><span className="detail-label">Out of Pocket Remaining</span><span className="detail-value">{formatCurrency(eligibility.out_of_pocket_remaining)}</span></div>
          </div>
        )}
      </div>
      <div className="card" style={{ marginTop: '24px' }}>
        <div className="card-header"><h3 className="card-title">Patient Claims</h3></div>
        {claims.length === 0 ? (
          <div className="empty-state"><div className="empty-state-title">No claims found</div></div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead><tr><th>Claim #</th><th>Service Date</th><th>Provider</th><th>Status</th><th>Total Charged</th><th>Total Paid</th><th>Actions</th></tr></thead>
              <tbody>
                {claims.map(c => (
                  <tr key={c.id}>
                    <td>{c.claim_number}</td>
                    <td>{formatDate(c.service_date)}</td>
                    <td>{c.provider_name || c.provider_npi}</td>
                    <td>{getClaimStatusPill(c.status)}</td>
                    <td className="amount">{formatCurrency(c.total_charge_amount)}</td>
                    <td className="amount amount-positive">{formatCurrency(c.total_paid_amount)}</td>
                    <td><button className="btn btn-sm btn-secondary" onClick={() => navigate(`/claims/${c.id}`)}>View</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Patient</h3><button className="modal-close" onClick={() => setEditModalOpen(false)}>×</button></div>
            <form onSubmit={handleUpdate}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group"><label className="form-label">First Name</label><input type="text" className="form-input" value={form.first_name || ''} onChange={e => setForm({ ...form, first_name: e.target.value })} /></div>
                  <div className="form-group"><label className="form-label">Last Name</label><input type="text" className="form-input" value={form.last_name || ''} onChange={e => setForm({ ...form, last_name: e.target.value })} /></div>
                </div>
                <div className="form-group"><label className="form-label">Middle Name</label><input type="text" className="form-input" value={form.middle_name || ''} onChange={e => setForm({ ...form, middle_name: e.target.value })} /></div>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Phone</label><input type="tel" className="form-input" value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
                  <div className="form-group"><label className="form-label">Email</label><input type="email" className="form-input" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
                </div>
                <div className="form-group"><label className="form-label">Address Line 1</label><input type="text" className="form-input" value={form.address_line1 || ''} onChange={e => setForm({ ...form, address_line1: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Address Line 2</label><input type="text" className="form-input" value={form.address_line2 || ''} onChange={e => setForm({ ...form, address_line2: e.target.value })} /></div>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">City</label><input type="text" className="form-input" value={form.city || ''} onChange={e => setForm({ ...form, city: e.target.value })} /></div>
                  <div className="form-group"><label className="form-label">State</label><input type="text" className="form-input" maxLength={2} value={form.state || ''} onChange={e => setForm({ ...form, state: e.target.value })} /></div>
                </div>
                <div className="form-group"><label className="form-label">Zip Code</label><input type="text" className="form-input" maxLength={10} value={form.zip_code || ''} onChange={e => setForm({ ...form, zip_code: e.target.value })} /></div>
                <div style={{ borderTop: '1px solid var(--color-border)', margin: '20px 0', paddingTop: '20px' }}><h4 style={{ marginBottom: '16px', color: 'var(--color-text-secondary)' }}>Insurance</h4></div>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Payer Name</label><input type="text" className="form-input" value={form.insurance_payer_name || ''} onChange={e => setForm({ ...form, insurance_payer_name: e.target.value })} /></div>
                  <div className="form-group"><label className="form-label">Payer ID</label><input type="text" className="form-input" value={form.insurance_payer_id || ''} onChange={e => setForm({ ...form, insurance_payer_id: e.target.value })} /></div>
                </div>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Member ID</label><input type="text" className="form-input" value={form.insurance_member_id || ''} onChange={e => setForm({ ...form, insurance_member_id: e.target.value })} /></div>
                  <div className="form-group"><label className="form-label">Group Number</label><input type="text" className="form-input" value={form.insurance_group_number || ''} onChange={e => setForm({ ...form, insurance_group_number: e.target.value })} /></div>
                </div>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Plan Type</label><select className="form-select" value={form.insurance_plan_type || ''} onChange={e => setForm({ ...form, insurance_plan_type: e.target.value as InsurancePlanType || undefined })}><option value="">Select...</option>{INSURANCE_PLAN_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.toUpperCase()}</option>)}</select></div>
                  <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.insurance_status || ''} onChange={e => setForm({ ...form, insurance_status: e.target.value as InsuranceStatus || undefined })}><option value="">Select...</option>{INSURANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}</select></div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? <span className="loading-spinner" /> : 'Update'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {verifyModalOpen && (
        <div className="modal-overlay" onClick={() => setVerifyModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <div className="modal-header"><h3 className="modal-title">Verify Eligibility</h3><button className="modal-close" onClick={() => setVerifyModalOpen(false)}>×</button></div>
            <form onSubmit={handleVerify}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label">Service Date <span className="required">*</span></label><input type="date" className="form-input" required value={verifyForm.service_date} onChange={e => setVerifyForm({ ...verifyForm, service_date: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Service Type Code</label><input type="text" className="form-input" maxLength={10} value={verifyForm.service_type_code} onChange={e => setVerifyForm({ ...verifyForm, service_type_code: e.target.value })} /></div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setVerifyModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? <span className="loading-spinner" /> : 'Verify'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}