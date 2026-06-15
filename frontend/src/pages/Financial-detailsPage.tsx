import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_customer_financial_details, create_customer_financial_details, update_customer_financial_details, get_customer } from '../api-client';
import type { CustomerFinancialDetailsResponse, CustomerFinancialDetailsCreateRequest, CustomerResponse } from '../types';
export default function FinancialDetailsPage() {
  const { customerId } = useParams<{ customerId: string }>();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<CustomerResponse | null>(null);
  const [details, setDetails] = useState<CustomerFinancialDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<CustomerFinancialDetailsCreateRequest>({ bank_name: '', account_number: '', ifsc_code: '', existing_loans_count: 0, existing_emi_amount: 0 });
  const load = async () => {
    if (!customerId) return;
    setLoading(true);
    try {
      const c = await get_customer(customerId);
      setCustomer(c);
      const d = await get_customer_financial_details(customerId);
      setDetails(d);
      setForm({ bank_name: d.bank_name, account_number: '', ifsc_code: d.ifsc_code, existing_loans_count: d.existing_loans_count, existing_emi_amount: d.existing_emi_amount });
    } catch { setDetails(null); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [customerId]);
  const handleSave = async () => {
    if (!customerId) return;
    try {
      if (details) await update_customer_financial_details(customerId, form);
      else await create_customer_financial_details(customerId, form);
      setToast('Financial details saved');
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
          <h1 className="page-title">Financial Details</h1>
          <p className="page-subtitle">{customer?.full_name || 'Loading...'}</p>
        </div>
        {!editing && <button className="btn btn-primary" onClick={() => setEditing(true)}>{details ? 'Edit' : 'Add'} Details</button>}
      </div>
      <div className="card">
        {loading ? <div className="loading"><div className="spinner"></div></div> : editing ? (
          <div>
            <div className="form-row">
              <div className="form-group"><label className="form-label required">Bank Name</label><input className="form-input" value={form.bank_name} onChange={e => setForm({ ...form, bank_name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Account Number</label><input className="form-input" value={form.account_number} onChange={e => setForm({ ...form, account_number: e.target.value })} /></div>
            </div>
            <div className="form-row">
              <div className="form-group"><label className="form-label required">IFSC Code</label><input className="form-input" value={form.ifsc_code} onChange={e => setForm({ ...form, ifsc_code: e.target.value.toUpperCase() })} /></div>
              <div className="form-group"><label className="form-label">Existing Loans</label><input className="form-input" type="number" value={form.existing_loans_count} onChange={e => setForm({ ...form, existing_loans_count: Number(e.target.value) })} /></div>
            </div>
            <div className="form-row">
              <div className="form-group"><label className="form-label">Existing EMI Amount</label><input className="form-input" type="number" value={form.existing_emi_amount} onChange={e => setForm({ ...form, existing_emi_amount: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="form-label">Credit Card Limit</label><input className="form-input" type="number" value={form.credit_card_limit || ''} onChange={e => setForm({ ...form, credit_card_limit: Number(e.target.value) })} /></div>
            </div>
            <div className="form-actions"><button className="btn btn-secondary" onClick={() => setEditing(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSave}>Save</button></div>
          </div>
        ) : details ? (
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Bank Name</div><div className="detail-value">{details.bank_name}</div></div>
            <div className="detail-item"><div className="detail-label">Account Number</div><div className="detail-value">{details.account_number_masked}</div></div>
            <div className="detail-item"><div className="detail-label">IFSC Code</div><div className="detail-value">{details.ifsc_code}</div></div>
            <div className="detail-item"><div className="detail-label">Existing Loans</div><div className="detail-value">{details.existing_loans_count}</div></div>
            <div className="detail-item"><div className="detail-label">Existing EMI</div><div className="detail-value amount">{formatCurrency(details.existing_emi_amount)}</div></div>
            <div className="detail-item"><div className="detail-label">Debt to Income</div><div className="detail-value">{(details.debt_to_income_ratio * 100).toFixed(1)}%</div></div>
          </div>
        ) : <div className="empty-state"><div className="empty-state-icon">🏦</div><div className="empty-state-title">No financial details</div><p>Add financial information for this customer.</p></div>}
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}