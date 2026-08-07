import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary, create_expense_claim, list_employees } from '../api-client';
import type { DashboardSummary, ExpenseClaimCreate, EmployeeResponse, ExpenseClaimStatus } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [form, setForm] = useState<ExpenseClaimCreate>({
    employee_id: '',
    description: '',
    expense_date: new Date().toISOString().split('T')[0],
    business_purpose: '',
    project_code: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    loadData();
  }, []);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadData = async () => {
    setLoading(true);
    try {
      const data = await get_dashboard_summary();
      setSummary(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadEmployees = async () => {
    try {
      const data = await list_employees({ page_size: 100 });
      setEmployees(data.items);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openModal = () => {
    loadEmployees();
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.employee_id || !form.description || !form.expense_date) {
      setToast('Please fill all required fields');
      return;
    }
    setSubmitting(true);
    try {
      const claim = await create_expense_claim(form);
      setShowModal(false);
      setForm({ employee_id: '', description: '', expense_date: new Date().toISOString().split('T')[0], business_purpose: '', project_code: '' });
      navigate(`/claims/${claim.id}`);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const formatCurrency = (amount: number) => `$${amount.toFixed(2)}`;
  const getStatusPillClass = (status: ExpenseClaimStatus) => {
    const map: Record<ExpenseClaimStatus, string> = {
      DRAFT: 'pill-gray', SUBMITTED: 'pill-blue', VALIDATING: 'pill-yellow',
      POLICY_REVIEW: 'pill-orange', PENDING_APPROVAL: 'pill-purple', APPROVED: 'pill-green',
      REJECTED: 'pill-red', PROCESSING: 'pill-cyan', PAID: 'pill-emerald'
    };
    return map[status] || 'pill-gray';
  };
  const handleStatusClick = (status: string) => {
    navigate(`/claims?status=${status}`);
  };
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p><button className="btn btn-primary" onClick={loadData}>Retry</button></div>;
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-primary" onClick={openModal}>+ New Claim</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/claims')}>
          <div className="stat-label">Total Claims</div>
          <div className="stat-value">{summary.total_claims}</div>
        </div>
        <div className="stat-card" onClick={() => handleStatusClick('PENDING_APPROVAL')}>
          <div className="stat-label">Pending Approval</div>
          <div className="stat-value">{summary.pending_approval_count}</div>
          <div className="stat-subtext">{formatCurrency(summary.pending_approval_amount)}</div>
        </div>
        <div className="stat-card" onClick={() => handleStatusClick('APPROVED')}>
          <div className="stat-label">Approved This Month</div>
          <div className="stat-value">{summary.approved_this_month}</div>
          <div className="stat-subtext">{formatCurrency(summary.approved_amount_this_month)}</div>
        </div>
        <div className="stat-card" onClick={() => handleStatusClick('REJECTED')}>
          <div className="stat-label">Rejected This Month</div>
          <div className="stat-value">{summary.rejected_this_month}</div>
        </div>
        <div className="stat-card" onClick={() => handleStatusClick('PROCESSING')}>
          <div className="stat-label">Processing</div>
          <div className="stat-value">{summary.processing_count}</div>
        </div>
        <div className="stat-card" onClick={() => handleStatusClick('PAID')}>
          <div className="stat-label">Paid This Month</div>
          <div className="stat-value">{summary.paid_this_month}</div>
          <div className="stat-subtext">{formatCurrency(summary.paid_amount_this_month)}</div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">Recent Claims</div>
        <div className="card-body" style={{ padding: 0 }}>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Claim #</th>
                  <th>Employee</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {summary.recent_claims.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: '2rem' }}>No recent claims</td></tr>
                ) : (
                  summary.recent_claims.map(claim => (
                    <tr key={claim.id} className="clickable" onClick={() => navigate(`/claims/${claim.id}`)}>
                      <td>{claim.claim_number}</td>
                      <td>{claim.employee_name}</td>
                      <td className="amount">{formatCurrency(claim.total_amount)}</td>
                      <td><span className={`pill ${getStatusPillClass(claim.status)}`}>{claim.status}</span></td>
                      <td>{new Date(claim.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create New Claim</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Employee</label>
                  <select className="form-select" value={form.employee_id} onChange={e => setForm({ ...form, employee_id: e.target.value })} required>
                    <option value="">Select employee</option>
                    {employees.map(emp => (
                      <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name} ({emp.employee_number})</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Description</label>
                  <input type="text" className="form-input" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Expense Date</label>
                  <input type="date" className="form-input" value={form.expense_date} onChange={e => setForm({ ...form, expense_date: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Business Purpose</label>
                  <textarea className="form-textarea" value={form.business_purpose || ''} onChange={e => setForm({ ...form, business_purpose: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Project Code</label>
                  <input type="text" className="form-input" value={form.project_code || ''} onChange={e => setForm({ ...form, project_code: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Creating...' : 'Create Claim'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}