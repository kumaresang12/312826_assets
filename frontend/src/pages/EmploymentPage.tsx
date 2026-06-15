import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_customer_employment, create_customer_employment, update_customer_employment, get_customer } from '../api-client';
import type { CustomerEmploymentResponse, CustomerEmploymentCreateRequest, CustomerResponse } from '../types';
import { EMPLOYMENT_TYPE_OPTIONS } from '../types';
export default function EmploymentPage() {
  const { customerId } = useParams<{ customerId: string }>();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<CustomerResponse | null>(null);
  const [employment, setEmployment] = useState<CustomerEmploymentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<CustomerEmploymentCreateRequest>({ employment_type: 'SALARIED', employer_name: '', monthly_income: 0 });
  const load = async () => {
    if (!customerId) return;
    setLoading(true);
    try {
      const c = await get_customer(customerId);
      setCustomer(c);
      const e = await get_customer_employment(customerId);
      setEmployment(e);
      setForm({ employment_type: e.employment_type, employer_name: e.employer_name, designation: e.designation || undefined, monthly_income: e.monthly_income, office_email: e.office_email || undefined });
    } catch { setEmployment(null); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [customerId]);
  const handleSave = async () => {
    if (!customerId) return;
    try {
      if (employment) await update_customer_employment(customerId, form);
      else await create_customer_employment(customerId, form);
      setToast('Employment details saved');
      setEditing(false);
      load();
    } catch (e) { setToast((e as Error).message); }
  };
  const formatCurrency = (n: number) => '₹' + n.toLocaleString('en-IN');
  return (
    <div>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: '8px' }}>← Back</button>
          <h1 className="page-title">Employment Details</h1>
          <p className="page-subtitle">{customer?.full_name || 'Loading...'}</p>
        </div>
        {!editing && <button className="btn btn-primary" onClick={() => setEditing(true)}>{employment ? 'Edit' : 'Add'} Employment</button>}
      </div>
      <div className="card">
        {loading ? <div className="loading"><div className="spinner"></div></div> : editing ? (
          <div>
            <div className="form-row">
              <div className="form-group"><label className="form-label required">Employment Type</label><select className="form-select" value={form.employment_type} onChange={e => setForm({ ...form, employment_type: e.target.value as CustomerEmploymentCreateRequest['employment_type'] })}>{EMPLOYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Employer Name</label><input className="form-input" value={form.employer_name} onChange={e => setForm({ ...form, employer_name: e.target.value })} /></div>
            </div>
            <div className="form-row">
              <div className="form-group"><label className="form-label">Designation</label><input className="form-input" value={form.designation || ''} onChange={e => setForm({ ...form, designation: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Monthly Income</label><input className="form-input" type="number" value={form.monthly_income} onChange={e => setForm({ ...form, monthly_income: Number(e.target.value) })} /></div>
            </div>
            <div className="form-row">
              <div className="form-group"><label className="form-label">Office Email</label><input className="form-input" type="email" value={form.office_email || ''} onChange={e => setForm({ ...form, office_email: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Office Phone</label><input className="form-input" value={form.office_phone || ''} onChange={e => setForm({ ...form, office_phone: e.target.value })} /></div>
            </div>
            <div className="form-actions"><button className="btn btn-secondary" onClick={() => setEditing(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSave}>Save</button></div>
          </div>
        ) : employment ? (
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Employment Type</div><div className="detail-value"><span className="badge badge-info">{employment.employment_type}</span></div></div>
            <div className="detail-item"><div className="detail-label">Employer</div><div className="detail-value">{employment.employer_name}</div></div>
            <div className="detail-item"><div className="detail-label">Designation</div><div className="detail-value">{employment.designation || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Monthly Income</div><div className="detail-value amount">{formatCurrency(employment.monthly_income)}</div></div>
            <div className="detail-item"><div className="detail-label">Years in Job</div><div className="detail-value">{employment.years_in_current_job}</div></div>
            <div className="detail-item"><div className="detail-label">Office Email</div><div className="detail-value">{employment.office_email || '-'}</div></div>
          </div>
        ) : <div className="empty-state"><div className="empty-state-icon">💼</div><div className="empty-state-title">No employment details</div><p>Add employment information for this customer.</p></div>}
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}