import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_loan, update_loan, get_customers } from '../api-client'
import { PRODUCT_TYPE_OPTIONS } from '../types'
import type { LoanResponse, LoanRequest, CustomerResponse } from '../types'

export default function LoanDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loan, setLoan] = useState<LoanResponse | null>(null);
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [form, setForm] = useState<LoanRequest>({
    customer_id: '',
    product_type: 'personal',
    requested_amount: 0,
    purpose: '',
    term_months: 12,
    employment_income: 0,
    other_income: 0,
    collateral_value: 0,
  });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      if (!id) return;
      try {
        const [loanData, customersData] = await Promise.all([
          get_loan(id),
          get_customers({ page_size: 100 })
        ]);
        setLoan(loanData);
        setCustomers(customersData.customers);
      } catch (error) {
        setToast((error as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [id]);

  const handleEdit = () => {
    if (!loan) return;
    setForm({
      customer_id: loan.customer_id,
      product_type: loan.product_type,
      requested_amount: loan.requested_amount,
      purpose: loan.purpose,
      term_months: loan.term_months,
      employment_income: loan.employment_income,
      other_income: loan.other_income,
      collateral_value: loan.collateral_value,
    });
    setShowEditModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loan) return;
    try {
      const updated = await update_loan(loan.id, form);
      setLoan(updated);
      setShowEditModal(false);
      setToast('Loan updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  if (loading) {
    return (
      <div className="page">
        <div className="loading">
          <div className="spinner"></div>
        </div>
      </div>
    );
  }

  if (!loan) {
    return (
      <div className="page">
        <div className="empty-state">
          <p>Loan not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Loan Details</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
          <button className="btn btn-primary" onClick={handleEdit}>
            Edit
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          Loan #{loan.loan_number}
        </div>
        <div className="card-content">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
            <div>
              <strong>Customer:</strong> {loan.customer_name}
            </div>
            <div>
              <strong>Product Type:</strong> {loan.product_type.charAt(0).toUpperCase() + loan.product_type.slice(1)}
            </div>
            <div>
              <strong>Requested Amount:</strong> ${loan.requested_amount.toLocaleString()}
            </div>
            <div>
              <strong>Approved Amount:</strong> {loan.approved_amount ? `$${loan.approved_amount.toLocaleString()}` : 'N/A'}
            </div>
            <div>
              <strong>Interest Rate:</strong> {loan.interest_rate ? `${loan.interest_rate}%` : 'N/A'}
            </div>
            <div>
              <strong>Term:</strong> {loan.term_months} months
            </div>
            <div>
              <strong>Purpose:</strong> {loan.purpose}
            </div>
            <div>
              <strong>Status:</strong>
              <span className={`status-pill status-${loan.status}`} style={{ marginLeft: '0.5rem' }}>
                {loan.status.replace('_', ' ').toUpperCase()}
              </span>
            </div>
            <div>
              <strong>Employment Income:</strong> ${loan.employment_income.toLocaleString()}
            </div>
            <div>
              <strong>Other Income:</strong> ${loan.other_income.toLocaleString()}
            </div>
            <div>
              <strong>Collateral Value:</strong> ${loan.collateral_value.toLocaleString()}
            </div>
            <div>
              <strong>Credit Score:</strong> {loan.credit_score || 'N/A'}
            </div>
            <div>
              <strong>Created:</strong> {new Date(loan.created_at).toLocaleString()}
            </div>
            <div>
              <strong>Updated:</strong> {new Date(loan.updated_at).toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Loan</h2>
            </div>
            <form onSubmit={handleSubmit} className="modal-content">
              <div className="form-group">
                <label className="form-label">Customer *</label>
                <select 
                  className="form-input" 
                  required
                  value={form.customer_id}
                  onChange={(e) => setForm(prev => ({ ...prev, customer_id: e.target.value }))}
                >
                  <option value="">Select Customer</option>
                  {customers.map(customer => (
                    <option key={customer.id} value={customer.id}>
                      {customer.full_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Product Type *</label>
                <select 
                  className="form-input" 
                  required
                  value={form.product_type}
                  onChange={(e) => setForm(prev => ({ ...prev, product_type: e.target.value as any }))}
                >
                  {PRODUCT_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Requested Amount *</label>
                <input 
                  type="number" 
                  className="form-input" 
                  required
                  min="1000"
                  value={form.requested_amount}
                  onChange={(e) => setForm(prev => ({ ...prev, requested_amount: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Term (Months) *</label>
                <input 
                  type="number" 
                  className="form-input" 
                  required
                  min="6"
                  max="360"
                  value={form.term_months}
                  onChange={(e) => setForm(prev => ({ ...prev, term_months: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Purpose *</label>
                <input 
                  type="text" 
                  className="form-input" 
                  required
                  maxLength={200}
                  value={form.purpose}
                  onChange={(e) => setForm(prev => ({ ...prev, purpose: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Employment Income</label>
                <input 
                  type="number" 
                  className="form-input" 
                  min="0"
                  value={form.employment_income}
                  onChange={(e) => setForm(prev => ({ ...prev, employment_income: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Other Income</label>
                <input 
                  type="number" 
                  className="form-input" 
                  min="0"
                  value={form.other_income}
                  onChange={(e) => setForm(prev => ({ ...prev, other_income: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Collateral Value</label>
                <input 
                  type="number" 
                  className="form-input" 
                  min="0"
                  value={form.collateral_value}
                  onChange={(e) => setForm(prev => ({ ...prev, collateral_value: Number(e.target.value) }))}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Loan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}