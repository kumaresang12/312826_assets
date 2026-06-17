import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_policyholder, update_policyholder, verify_policyholder_eligibility } from '../api-client';
import type { PolicyholderResponse, PolicyholderUpdate, EligibilityResult } from '../types';
import { POLICYHOLDER_STATUS_OPTIONS, COVERAGE_TYPE_OPTIONS } from '../types';
export default function PolicyholderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<PolicyholderResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [eligibility, setEligibility] = useState<EligibilityResult | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [form, setForm] = useState<PolicyholderUpdate>({});
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const res = await get_policyholder(id);
        setData(res);
        setForm({
          first_name: res.first_name,
          last_name: res.last_name,
          email: res.email,
          phone: res.phone || '',
          status: res.status,
          coverage_type: res.coverage_type,
        });
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleVerifyEligibility = async () => {
    if (!id) return;
    setVerifying(true);
    try {
      const result = await verify_policyholder_eligibility(id);
      setEligibility(result);
      setToast(result.eligible ? 'Policyholder is eligible' : 'Policyholder is not eligible');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setVerifying(false);
    }
  };
  const handleUpdate = async () => {
    if (!id) return;
    try {
      const res = await update_policyholder(id, form);
      setData(res);
      setShowEdit(false);
      setToast('Policyholder updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const formatCurrency = (val: number) => `$${val.toFixed(2)}`;
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', suspended: 'pill-red' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status}</span>;
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!data) return <div className="error">Policyholder not found</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Policyholder: {data.first_name} {data.last_name}</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={() => setShowEdit(true)}>Edit</button>
          <button className="btn btn-success" onClick={handleVerifyEligibility} disabled={verifying}>
            {verifying ? 'Verifying...' : 'Verify Eligibility'}
          </button>
        </div>
      </div>
      {eligibility && (
        <div className="card" style={{ background: eligibility.eligible ? '#dcfce7' : '#fee2e2' }}>
          <h3 style={{ marginBottom: '0.5rem' }}>Eligibility Result</h3>
          <p><strong>Eligible:</strong> {eligibility.eligible ? 'Yes' : 'No'}</p>
          <p><strong>Coverage Active:</strong> {eligibility.coverage_active ? 'Yes' : 'No'}</p>
          <p><strong>Coverage Start:</strong> {eligibility.coverage_start_date}</p>
          <p><strong>Coverage End:</strong> {eligibility.coverage_end_date || 'N/A'}</p>
          <p><strong>Remaining Deductible:</strong> {formatCurrency(eligibility.remaining_deductible)}</p>
          <p><strong>Out of Pocket Max Remaining:</strong> {formatCurrency(eligibility.out_of_pocket_max_remaining)}</p>
        </div>
      )}
      <div className="card">
        <div className="detail-grid">
          <div className="detail-section">
            <h3>Personal Information</h3>
            <div className="detail-row"><span className="detail-label">Member ID</span><span className="detail-value">{data.member_id}</span></div>
            <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{data.first_name} {data.last_name}</span></div>
            <div className="detail-row"><span className="detail-label">Date of Birth</span><span className="detail-value">{data.date_of_birth}</span></div>
            <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{data.email}</span></div>
            <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{data.phone || 'N/A'}</span></div>
          </div>
          <div className="detail-section">
            <h3>Address</h3>
            <div className="detail-row"><span className="detail-label">Address</span><span className="detail-value">{data.address_line1 || 'N/A'}</span></div>
            {data.address_line2 && <div className="detail-row"><span className="detail-label">Address 2</span><span className="detail-value">{data.address_line2}</span></div>}
            <div className="detail-row"><span className="detail-label">City</span><span className="detail-value">{data.city || 'N/A'}</span></div>
            <div className="detail-row"><span className="detail-label">State</span><span className="detail-value">{data.state || 'N/A'}</span></div>
            <div className="detail-row"><span className="detail-label">Postal Code</span><span className="detail-value">{data.postal_code || 'N/A'}</span></div>
            <div className="detail-row"><span className="detail-label">Country</span><span className="detail-value">{data.country}</span></div>
          </div>
          <div className="detail-section">
            <h3>Coverage Information</h3>
            <div className="detail-row"><span className="detail-label">Status</span>{getStatusPill(data.status)}</div>
            <div className="detail-row"><span className="detail-label">Coverage Type</span><span className="detail-value">{data.coverage_type}</span></div>
            <div className="detail-row"><span className="detail-label">Coverage Start</span><span className="detail-value">{data.coverage_start_date}</span></div>
            <div className="detail-row"><span className="detail-label">Coverage End</span><span className="detail-value">{data.coverage_end_date || 'N/A'}</span></div>
          </div>
          <div className="detail-section">
            <h3>Financial</h3>
            <div className="detail-row"><span className="detail-label">Annual Deductible</span><span className="detail-value">{formatCurrency(data.annual_deductible)}</span></div>
            <div className="detail-row"><span className="detail-label">Deductible Met</span><span className="detail-value">{formatCurrency(data.deductible_met)}</span></div>
            <div className="detail-row"><span className="detail-label">Out of Pocket Max</span><span className="detail-value">{formatCurrency(data.out_of_pocket_max)}</span></div>
            <div className="detail-row"><span className="detail-label">Out of Pocket Spent</span><span className="detail-value">{formatCurrency(data.out_of_pocket_spent)}</span></div>
          </div>
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Policyholder</h2>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input type="text" className="form-input" value={form.first_name || ''}
                    onChange={e => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input type="text" className="form-input" value={form.last_name || ''}
                    onChange={e => setForm({ ...form, last_name: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input type="email" className="form-input" value={form.email || ''}
                    onChange={e => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input type="text" className="form-input" value={form.phone || ''}
                    onChange={e => setForm({ ...form, phone: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || ''}
                    onChange={e => setForm({ ...form, status: e.target.value as PolicyholderUpdate['status'] })}>
                    {POLICYHOLDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Coverage Type</label>
                  <select className="form-select" value={form.coverage_type || ''}
                    onChange={e => setForm({ ...form, coverage_type: e.target.value as PolicyholderUpdate['coverage_type'] })}>
                    {COVERAGE_TYPE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}