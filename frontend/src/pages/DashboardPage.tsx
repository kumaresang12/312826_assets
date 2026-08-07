import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary, get_recent_invoices, get_pending_approvals, approve_invoice, reject_invoice } from '../api-client';
import type { DashboardSummary, InvoiceResponse, InvoiceApproval, InvoiceRejection } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [recentInvoices, setRecentInvoices] = useState<InvoiceResponse[]>([]);
  const [pendingApprovals, setPendingApprovals] = useState<InvoiceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [approveModal, setApproveModal] = useState<InvoiceResponse | null>(null);
  const [rejectModal, setRejectModal] = useState<InvoiceResponse | null>(null);
  const [approveForm, setApproveForm] = useState<InvoiceApproval>({ approved_by: '', approval_notes: '' });
  const [rejectForm, setRejectForm] = useState<InvoiceRejection>({ rejected_by: '', rejection_reason: '' });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      try {
        const [s, r, p] = await Promise.all([get_dashboard_summary(), get_recent_invoices(5), get_pending_approvals(5)]);
        setSummary(s);
        setRecentInvoices(r);
        setPendingApprovals(p);
      } catch (e) { showToast((e as Error).message, 'error'); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const formatCurrency = (n: number) => `$${n.toFixed(2)}`;
  const formatDate = (d: string) => { const dt = new Date(d); return `${(dt.getMonth() + 1).toString().padStart(2, '0')}/${dt.getDate().toString().padStart(2, '0')}/${dt.getFullYear()}`; };
  const handleApprove = async () => {
    if (!approveModal || !approveForm.approved_by) return;
    setSubmitting(true);
    try {
      await approve_invoice(approveModal.id, approveForm);
      setPendingApprovals(prev => prev.filter(i => i.id !== approveModal.id));
      setApproveModal(null);
      setApproveForm({ approved_by: '', approval_notes: '' });
      showToast('Invoice approved', 'success');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const handleReject = async () => {
    if (!rejectModal || !rejectForm.rejected_by || !rejectForm.rejection_reason) return;
    setSubmitting(true);
    try {
      await reject_invoice(rejectModal.id, rejectForm);
      setPendingApprovals(prev => prev.filter(i => i.id !== rejectModal.id));
      setRejectModal(null);
      setRejectForm({ rejected_by: '', rejection_reason: '' });
      showToast('Invoice rejected', 'success');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  if (loading) return <div className="loading">Loading dashboard...</div>;
  return (
    <div>
      <h1 className="page-title" style={{ marginBottom: '1.5rem' }}>Dashboard</h1>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/tenants')}>
          <div className="stat-label">Total Tenants</div>
          <div className="stat-value">{summary?.total_tenants ?? 0}</div>
        </div>
        <div className="stat-card success">
          <div className="stat-label">Active Tenants</div>
          <div className="stat-value">{summary?.active_tenants ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Invoices This Month</div>
          <div className="stat-value">{summary?.total_invoices_this_month ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Invoiced</div>
          <div className="stat-value">{formatCurrency(summary?.total_invoiced_amount ?? 0)}</div>
        </div>
        <div className="stat-card success">
          <div className="stat-label">Total Collected</div>
          <div className="stat-value">{formatCurrency(summary?.total_collected_amount ?? 0)}</div>
        </div>
        <div className="stat-card warning">
          <div className="stat-label">Outstanding</div>
          <div className="stat-value">{formatCurrency(summary?.total_outstanding_amount ?? 0)}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/invoices?status=SUBMITTED')}>
          <div className="stat-label">Pending Approvals</div>
          <div className="stat-value">{summary?.pending_approvals_count ?? 0}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/invoices')}>
          <div className="stat-label">Overdue Invoices</div>
          <div className="stat-value">{summary?.overdue_invoices_count ?? 0}</div>
        </div>
        <div className="stat-card warning">
          <div className="stat-label">Unreconciled Payments</div>
          <div className="stat-value">{summary?.unreconciled_payments_count ?? 0}</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div className="card">
          <div className="card-title">Recent Invoices</div>
          {recentInvoices.length === 0 ? <div className="empty-state">No recent invoices</div> : (
            <table style={{ width: '100%' }}>
              <thead><tr><th>Invoice #</th><th>Tenant</th><th>Amount</th><th>Status</th></tr></thead>
              <tbody>
                {recentInvoices.map(inv => (
                  <tr key={inv.id} className="clickable-row" onClick={() => navigate(`/invoices/${inv.id}`)}>
                    <td>{inv.invoice_number}</td>
                    <td>{inv.tenant_name}</td>
                    <td>{formatCurrency(inv.total_amount)}</td>
                    <td><span className={`pill pill-${inv.status === 'PAID' ? 'green' : inv.status === 'DRAFT' ? 'gray' : inv.status === 'SUBMITTED' ? 'blue' : inv.status === 'APPROVED' ? 'cyan' : inv.status === 'ISSUED' ? 'green' : inv.status === 'PARTIALLY_PAID' ? 'yellow' : 'red'}`}>{inv.status}</span>{inv.is_overdue && <span className="overdue-badge">Overdue</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="card">
          <div className="card-title">Pending Approvals</div>
          {pendingApprovals.length === 0 ? <div className="empty-state">No pending approvals</div> : (
            <table style={{ width: '100%' }}>
              <thead><tr><th>Invoice #</th><th>Tenant</th><th>Amount</th><th>Actions</th></tr></thead>
              <tbody>
                {pendingApprovals.map(inv => (
                  <tr key={inv.id}>
                    <td>{inv.invoice_number}</td>
                    <td>{inv.tenant_name}</td>
                    <td>{formatCurrency(inv.total_amount)}</td>
                    <td className="actions-cell">
                      <button className="btn btn-success btn-sm" onClick={() => { setApproveModal(inv); setApproveForm({ approved_by: '', approval_notes: '' }); }}>Approve</button>
                      <button className="btn btn-danger btn-sm" onClick={() => { setRejectModal(inv); setRejectForm({ rejected_by: '', rejection_reason: '' }); }}>Reject</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      {approveModal && (
        <div className="modal-overlay" onClick={() => setApproveModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Approve Invoice {approveModal.invoice_number}</span><button className="btn btn-icon" onClick={() => setApproveModal(null)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Approved By <span className="required">*</span></label><input className="form-input" value={approveForm.approved_by} onChange={e => setApproveForm({ ...approveForm, approved_by: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-input" value={approveForm.approval_notes ?? ''} onChange={e => setApproveForm({ ...approveForm, approval_notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setApproveModal(null)}>Cancel</button><button className="btn btn-success" onClick={handleApprove} disabled={submitting || !approveForm.approved_by}>{submitting ? 'Approving...' : 'Approve'}</button></div>
          </div>
        </div>
      )}
      {rejectModal && (
        <div className="modal-overlay" onClick={() => setRejectModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Reject Invoice {rejectModal.invoice_number}</span><button className="btn btn-icon" onClick={() => setRejectModal(null)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Rejected By <span className="required">*</span></label><input className="form-input" value={rejectForm.rejected_by} onChange={e => setRejectForm({ ...rejectForm, rejected_by: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Rejection Reason <span className="required">*</span></label><textarea className="form-input" value={rejectForm.rejection_reason} onChange={e => setRejectForm({ ...rejectForm, rejection_reason: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setRejectModal(null)}>Cancel</button><button className="btn btn-danger" onClick={handleReject} disabled={submitting || !rejectForm.rejected_by || !rejectForm.rejection_reason}>{submitting ? 'Rejecting...' : 'Reject'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}