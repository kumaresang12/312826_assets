import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_expense_claim, update_expense_claim, delete_expense_claim, submit_expense_claim, create_expense_claim_line, update_expense_claim_line, delete_expense_claim_line, list_expense_categories } from '../api-client';
import type { ExpenseClaimDetailResponse, ExpenseClaimUpdate, ExpenseClaimLineCreate, ExpenseClaimLineUpdate, ExpenseClaimLineResponse, ExpenseCategoryResponse, ExpenseClaimStatus, ValidationStatus, ComplianceStatus, ApprovalStatus } from '../types';
export default function ClaimDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [claim, setClaim] = useState<ExpenseClaimDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showLineModal, setShowLineModal] = useState(false);
  const [editForm, setEditForm] = useState<ExpenseClaimUpdate>({});
  const [lineForm, setLineForm] = useState<ExpenseClaimLineCreate>({ expense_claim_id: '', category_id: '', description: '', amount: 0, expense_date: '' });
  const [editingLine, setEditingLine] = useState<ExpenseClaimLineResponse | null>(null);
  const [categories, setCategories] = useState<ExpenseCategoryResponse[]>([]);
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => { if (id) loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadData = async () => {
    setLoading(true);
    try { const data = await get_expense_claim(id!); setClaim(data); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  const loadCategories = async () => {
    try { const data = await list_expense_categories({ is_active: true, page_size: 100 }); setCategories(data.items); }
    catch (e) { setToast((e as Error).message); }
  };
  const openEditModal = () => {
    if (!claim) return;
    setEditForm({ description: claim.description, expense_date: claim.expense_date, business_purpose: claim.business_purpose, project_code: claim.project_code });
    setShowEditModal(true);
  };
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try { await update_expense_claim(id!, editForm); setShowEditModal(false); setToast('Claim updated'); loadData(); }
    catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async () => {
    if (!window.confirm('Delete this claim?')) return;
    try { await delete_expense_claim(id!); setToast('Claim deleted'); navigate('/claims'); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleSubmitClaim = async () => {
    setSubmitting(true);
    try { await submit_expense_claim(id!); setToast('Claim submitted'); loadData(); }
    catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const openLineModal = (line?: ExpenseClaimLineResponse) => {
    loadCategories();
    if (line) {
      setEditingLine(line);
      setLineForm({ expense_claim_id: id!, category_id: line.category_id, description: line.description, amount: line.amount, expense_date: line.expense_date, merchant_name: line.merchant_name, receipt_url: line.receipt_url, vat_amount: line.vat_amount });
    } else {
      setEditingLine(null);
      setLineForm({ expense_claim_id: id!, category_id: '', description: '', amount: 0, expense_date: claim?.expense_date || '', merchant_name: '', receipt_url: '', vat_amount: null });
    }
    setShowLineModal(true);
  };
  const handleLineSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingLine) {
        const updateData: ExpenseClaimLineUpdate = { category_id: lineForm.category_id, description: lineForm.description, amount: lineForm.amount, expense_date: lineForm.expense_date, merchant_name: lineForm.merchant_name, receipt_url: lineForm.receipt_url, vat_amount: lineForm.vat_amount };
        await update_expense_claim_line(editingLine.id, updateData);
        setToast('Line updated');
      } else {
        await create_expense_claim_line(lineForm);
        setToast('Line added');
      }
      setShowLineModal(false);
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDeleteLine = async (lineId: string) => {
    if (!window.confirm('Delete this line item?')) return;
    try { await delete_expense_claim_line(lineId); setToast('Line deleted'); loadData(); }
    catch (e) { setToast((e as Error).message); }
  };
  const formatCurrency = (amount: number, currency = 'USD') => `${currency} ${amount.toFixed(2)}`;
  const getStatusPillClass = (status: ExpenseClaimStatus) => {
    const map: Record<ExpenseClaimStatus, string> = { DRAFT: 'pill-gray', SUBMITTED: 'pill-blue', VALIDATING: 'pill-yellow', POLICY_REVIEW: 'pill-orange', PENDING_APPROVAL: 'pill-purple', APPROVED: 'pill-green', REJECTED: 'pill-red', PROCESSING: 'pill-cyan', PAID: 'pill-emerald' };
    return map[status] || 'pill-gray';
  };
  const getCompliancePillClass = (status: ComplianceStatus | null) => {
    if (!status) return 'pill-gray';
    const map: Record<ComplianceStatus, string> = { PENDING: 'pill-gray', COMPLIANT: 'pill-green', EXCEPTION: 'pill-yellow', NON_COMPLIANT: 'pill-red' };
    return map[status];
  };
  const getValidationPillClass = (status: ValidationStatus) => {
    const map: Record<ValidationStatus, string> = { PENDING: 'pill-gray', VALID: 'pill-green', INVALID: 'pill-red', REQUIRES_REVIEW: 'pill-yellow' };
    return map[status];
  };
  const getApprovalPillClass = (status: ApprovalStatus) => {
    const map: Record<ApprovalStatus, string> = { PENDING: 'pill-yellow', APPROVED: 'pill-green', REJECTED: 'pill-red' };
    return map[status];
  };
  if (loading) return <div className="loading">Loading claim...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p><button className="btn btn-primary" onClick={loadData}>Retry</button></div>;
  if (!claim) return null;
  const canEdit = claim.status === 'DRAFT';
  const canSubmit = claim.status === 'DRAFT' && claim.line_items.length > 0;
  const canDelete = claim.status === 'DRAFT';
  return (
    <div>
      <a className="back-link" onClick={() => navigate('/claims')} style={{ cursor: 'pointer' }}>← Back to Claims</a>
      <div className="page-header">
        <h1 className="page-title">Claim {claim.claim_number}</h1>
        <div className="btn-group">
          {canEdit && <button className="btn btn-secondary" onClick={openEditModal}>Edit</button>}
          {canSubmit && <button className="btn btn-primary" onClick={handleSubmitClaim} disabled={submitting}>{submitting ? 'Submitting...' : 'Submit'}</button>}
          {canDelete && <button className="btn btn-danger" onClick={handleDelete}>Delete</button>}
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${getStatusPillClass(claim.status)}`}>{claim.status}</span></div></div>
            <div className="detail-item"><div className="detail-label">Total Amount</div><div className="detail-value amount">{formatCurrency(claim.total_amount, claim.currency)}</div></div>
            <div className="detail-item"><div className="detail-label">Employee</div><div className="detail-value">{claim.employee_name}</div></div>
            <div className="detail-item"><div className="detail-label">Department</div><div className="detail-value">{claim.employee_department}</div></div>
            <div className="detail-item"><div className="detail-label">Expense Date</div><div className="detail-value">{new Date(claim.expense_date).toLocaleDateString()}</div></div>
            <div className="detail-item"><div className="detail-label">Compliance</div><div className="detail-value"><span className={`pill ${getCompliancePillClass(claim.compliance_status)}`}>{claim.compliance_status || 'N/A'}</span></div></div>
            <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Description</div><div className="detail-value">{claim.description}</div></div>
            {claim.business_purpose && <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Business Purpose</div><div className="detail-value">{claim.business_purpose}</div></div>}
            {claim.project_code && <div className="detail-item"><div className="detail-label">Project Code</div><div className="detail-value">{claim.project_code}</div></div>}
          </div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Line Items ({claim.line_items.length})</span>
          {canEdit && <button className="btn btn-sm btn-primary" onClick={() => openLineModal()}>+ Add Line</button>}
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          {claim.line_items.length === 0 ? (
            <div className="empty-state"><p>No line items</p>{canEdit && <button className="btn btn-primary" onClick={() => openLineModal()}>Add First Item</button>}</div>
          ) : (
            <div className="table-container">
              <table>
                <thead><tr><th>Category</th><th>Description</th><th>Amount</th><th>Date</th><th>Merchant</th><th>Validation</th>{canEdit && <th>Actions</th>}</tr></thead>
                <tbody>
                  {claim.line_items.map(line => (
                    <tr key={line.id}>
                      <td>{line.category_name}</td>
                      <td>{line.description}</td>
                      <td className="amount">{formatCurrency(line.amount)}</td>
                      <td>{new Date(line.expense_date).toLocaleDateString()}</td>
                      <td>{line.merchant_name || '-'}</td>
                      <td><span className={`pill ${getValidationPillClass(line.validation_status)}`}>{line.validation_status}</span></td>
                      {canEdit && (
                        <td className="actions-cell">
                          <button className="icon-btn" onClick={() => openLineModal(line)} title="Edit">✏️</button>
                          <button className="icon-btn" onClick={() => handleDeleteLine(line.id)} title="Delete">🗑️</button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
      {claim.approval_history.length > 0 && (
        <div className="card">
          <div className="card-header">Approval History</div>
          <div className="card-body">
            {claim.approval_history.map((h, i) => (
              <div key={i} className="history-item">
                <div className="history-header">
                  <span className="history-approver">Level {h.approval_level}: {h.approver_name}</span>
                  <span className="history-date">{h.decision_date ? new Date(h.decision_date).toLocaleString() : 'Pending'}</span>
                </div>
                <span className={`pill ${getApprovalPillClass(h.status)}`}>{h.status}</span>
                {h.comments && <p style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>{h.comments}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Claim</h3><button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button></div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Description</label><input type="text" className="form-input" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label required">Expense Date</label><input type="date" className="form-input" value={editForm.expense_date || ''} onChange={e => setEditForm({ ...editForm, expense_date: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label">Business Purpose</label><textarea className="form-textarea" value={editForm.business_purpose || ''} onChange={e => setEditForm({ ...editForm, business_purpose: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Project Code</label><input type="text" className="form-input" value={editForm.project_code || ''} onChange={e => setEditForm({ ...editForm, project_code: e.target.value })} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
            </form>
          </div>
        </div>
      )}
      {showLineModal && (
        <div className="modal-overlay" onClick={() => setShowLineModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{editingLine ? 'Edit Line Item' : 'Add Line Item'}</h3><button className="modal-close" onClick={() => setShowLineModal(false)}>&times;</button></div>
            <form onSubmit={handleLineSubmit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Category</label><select className="form-select" value={lineForm.category_id} onChange={e => setLineForm({ ...lineForm, category_id: e.target.value })} required><option value="">Select category</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Description</label><input type="text" className="form-input" value={lineForm.description} onChange={e => setLineForm({ ...lineForm, description: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label required">Amount</label><input type="number" step="0.01" min="0.01" className="form-input" value={lineForm.amount} onChange={e => setLineForm({ ...lineForm, amount: parseFloat(e.target.value) || 0 })} required /></div>
                <div className="form-group"><label className="form-label required">Expense Date</label><input type="date" className="form-input" value={lineForm.expense_date} onChange={e => setLineForm({ ...lineForm, expense_date: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label">Merchant Name</label><input type="text" className="form-input" value={lineForm.merchant_name || ''} onChange={e => setLineForm({ ...lineForm, merchant_name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Receipt URL</label><input type="text" className="form-input" value={lineForm.receipt_url || ''} onChange={e => setLineForm({ ...lineForm, receipt_url: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">VAT Amount</label><input type="number" step="0.01" min="0" className="form-input" value={lineForm.vat_amount ?? ''} onChange={e => setLineForm({ ...lineForm, vat_amount: e.target.value ? parseFloat(e.target.value) : null })} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowLineModal(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}