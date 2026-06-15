import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_invoices, create_invoice, get_invoice, update_invoice, delete_invoice, process_invoice, approve_invoice, reject_invoice, list_vendors } from '../api-client';
import type { InvoiceResponse, InvoiceCreate, InvoiceUpdate, InvoiceListParams, VendorResponse, ApprovalAction, RejectionAction } from '../types';
import { INVOICE_STATUS_OPTIONS, APPROVAL_TIER_OPTIONS } from '../types';
export default function InvoicesPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [items, setItems] = useState<InvoiceResponse[]>([]);
  const [vendors, setVendors] = useState<VendorResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<InvoiceListParams>({ page: 1, page_size: 20 });
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showApprove, setShowApprove] = useState(false);
  const [showReject, setShowReject] = useState(false);
  const [selected, setSelected] = useState<InvoiceResponse | null>(null);
  const [detail, setDetail] = useState<InvoiceResponse | null>(null);
  const [processing, setProcessing] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [form, setForm] = useState<InvoiceCreate>({ vendor_id: '', amount: 0, currency: 'USD', invoice_date: '', due_date: '' });
  const [editForm, setEditForm] = useState<InvoiceUpdate>({});
  const [approveForm, setApproveForm] = useState<ApprovalAction>({ approver_id: '' });
  const [rejectForm, setRejectForm] = useState<RejectionAction>({ rejector_id: '', reason: '' });
  const showToast = (msg: string, type: 'success' | 'error') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const loadData = async () => {
    setLoading(true);
    try {
      const [res, v] = await Promise.all([list_invoices(filters), list_vendors({ page_size: 100 })]);
      setItems(res.items); setTotal(res.total); setVendors(v.items);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  const loadDetail = async (invoiceId: string) => {
    try { const d = await get_invoice(invoiceId); setDetail(d); }
    catch (e) { showToast((e as Error).message, 'error'); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (id) loadDetail(id); else setDetail(null); }, [id]);
  const handleCreate = async () => {
    try { await create_invoice(form); setShowCreate(false); loadData(); showToast('Invoice created', 'success'); }
    catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleUpdate = async () => {
    if (!selected) return;
    try { await update_invoice(selected.id, editForm); setShowEdit(false); loadData(); if (id) loadDetail(id); showToast('Invoice updated', 'success'); }
    catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleDelete = async (item: InvoiceResponse) => {
    if (!window.confirm('Delete this invoice?')) return;
    try { await delete_invoice(item.id); loadData(); showToast('Invoice deleted', 'success'); }
    catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleProcess = async (item: InvoiceResponse) => {
    setProcessing(item.id);
    try { await process_invoice(item.id); loadData(); if (id) loadDetail(id); showToast('Processing started', 'success'); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setProcessing(null); }
  };
  const handleApprove = async () => {
    if (!selected) return;
    try { await approve_invoice(selected.id, approveForm); setShowApprove(false); loadData(); if (id) loadDetail(id); showToast('Invoice approved', 'success'); }
    catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleReject = async () => {
    if (!selected) return;
    try { await reject_invoice(selected.id, rejectForm); setShowReject(false); loadData(); if (id) loadDetail(id); showToast('Invoice rejected', 'success'); }
    catch (e) { showToast((e as Error).message, 'error'); }
  };
  const openEdit = (item: InvoiceResponse) => { setSelected(item); setEditForm({ amount: item.amount, due_date: item.due_date, description: item.description, gl_code: item.gl_code }); setShowEdit(true); };
  const openApprove = (item: InvoiceResponse) => { setSelected(item); setApproveForm({ approver_id: '' }); setShowApprove(true); };
  const openReject = (item: InvoiceResponse) => { setSelected(item); setRejectForm({ rejector_id: '', reason: '' }); setShowReject(true); };
  const statusPill = (s: string) => {
    const cls = s.includes('pending') ? 'pill-warning' : s === 'approved' ? 'pill-success' : s === 'rejected' ? 'pill-danger' : s === 'paid' ? 'pill-info' : 'pill-gray';
    return <span className={`pill ${cls}`}>{s.replace(/_/g, ' ')}</span>;
  };
  const columns: Column<InvoiceResponse>[] = [
    { key: 'invoice_number', header: 'Invoice #' },
    { key: 'vendor_name', header: 'Vendor' },
    { key: 'amount', header: 'Amount', render: (v, r) => `${r.currency} ${Number(v).toLocaleString()}` },
    { key: 'status', header: 'Status', render: v => statusPill(String(v)) },
    { key: 'approval_tier', header: 'Tier', render: v => <span className="pill pill-primary">{String(v)}</span> },
    { key: 'due_date', header: 'Due Date', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div style={{ display: 'flex', gap: '8px' }} onClick={e => e.stopPropagation()}>
        <button className="btn btn-sm btn-secondary" onClick={() => openEdit(r)}>✏️</button>
        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(r)}>🗑️</button>
      </div>
    )}
  ];
  if (id && detail) {
    return (
      <div>
        <div className="page-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button className="btn btn-secondary" onClick={() => navigate('/invoices')}>← Back</button>
            <h1 className="page-title">Invoice {detail.invoice_number}</h1>
            {statusPill(detail.status)}
          </div>
          <div className="actions-bar">
            <button className="btn btn-primary" onClick={() => handleProcess(detail)} disabled={processing === detail.id}>
              {processing === detail.id ? '⏳ Processing...' : '▶️ Process'}
            </button>
            {detail.status === 'pending_approval' && (
              <>
                <button className="btn btn-success" onClick={() => openApprove(detail)}>✅ Approve</button>
                <button className="btn btn-danger" onClick={() => openReject(detail)}>❌ Reject</button>
              </>
            )}
            <button className="btn btn-secondary" onClick={() => openEdit(detail)}>✏️ Edit</button>
          </div>
        </div>
        <div className="detail-layout">
          <div className="detail-main">
            <div className="detail-section">
              <div className="detail-section-title">Invoice Details</div>
              <div className="detail-row"><span className="detail-label">Invoice Number</span><span className="detail-value">{detail.invoice_number}</span></div>
              <div className="detail-row"><span className="detail-label">External Number</span><span className="detail-value">{detail.invoice_number_external || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Vendor</span><span className="detail-value">{detail.vendor_name}</span></div>
              <div className="detail-row"><span className="detail-label">Amount</span><span className="detail-value">{detail.currency} {detail.amount.toLocaleString()}</span></div>
              <div className="detail-row"><span className="detail-label">Invoice Date</span><span className="detail-value">{new Date(detail.invoice_date).toLocaleDateString()}</span></div>
              <div className="detail-row"><span className="detail-label">Due Date</span><span className="detail-value">{new Date(detail.due_date).toLocaleDateString()}</span></div>
              <div className="detail-row"><span className="detail-label">Description</span><span className="detail-value">{detail.description || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">GL Code</span><span className="detail-value">{detail.gl_code || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">PO Number</span><span className="detail-value">{detail.po_number || '-'}</span></div>
            </div>
            {detail.line_items && detail.line_items.length > 0 && (
              <div className="detail-section">
                <div className="detail-section-title">Line Items</div>
                <table className="table">
                  <thead><tr><th>Description</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr></thead>
                  <tbody>
                    {detail.line_items.map((li, i) => (
                      <tr key={i}><td>{li.description}</td><td>{li.quantity}</td><td>{li.unit_price}</td><td>{li.total ?? li.quantity * li.unit_price}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          <div className="detail-sidebar">
            <div className="detail-section">
              <div className="detail-section-title">Processing Info</div>
              <div className="detail-row"><span className="detail-label">Status</span>{statusPill(detail.status)}</div>
              <div className="detail-row"><span className="detail-label">Approval Tier</span><span className="pill pill-primary">{detail.approval_tier}</span></div>
              <div className="detail-row"><span className="detail-label">OCR Confidence</span><span className="detail-value">{detail.ocr_confidence ? `${(detail.ocr_confidence * 100).toFixed(0)}%` : '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Validation Score</span><span className="detail-value">{detail.validation_score ? `${(detail.validation_score * 100).toFixed(0)}%` : '-'}</span></div>
              <div className="detail-row"><span className="detail-label">PO Match Score</span><span className="detail-value">{detail.po_match_score ? `${(detail.po_match_score * 100).toFixed(0)}%` : '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Risk Score</span><span className="detail-value">{detail.risk_score?.toFixed(2) ?? '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Duplicate Flag</span><span className="detail-value">{detail.duplicate_flag ? '⚠️ Yes' : 'No'}</span></div>
            </div>
            <div className="detail-section">
              <div className="detail-section-title">Timestamps</div>
              <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{new Date(detail.created_at).toLocaleString()}</span></div>
              <div className="detail-row"><span className="detail-label">Updated</span><span className="detail-value">{new Date(detail.updated_at).toLocaleString()}</span></div>
              <div className="detail-row"><span className="detail-label">Processed</span><span className="detail-value">{detail.processed_at ? new Date(detail.processed_at).toLocaleString() : '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Approved</span><span className="detail-value">{detail.approved_at ? new Date(detail.approved_at).toLocaleString() : '-'}</span></div>
            </div>
          </div>
        </div>
        {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}
        {showEdit && <Modal title="Edit Invoice" onClose={() => setShowEdit(false)} onSubmit={handleUpdate}>
          <div className="form-group"><label className="form-label">Amount</label><input type="number" className="form-input" value={editForm.amount ?? ''} onChange={e => setEditForm({ ...editForm, amount: Number(e.target.value) })} /></div>
          <div className="form-group"><label className="form-label">Due Date</label><input type="date" className="form-input" value={editForm.due_date ?? ''} onChange={e => setEditForm({ ...editForm, due_date: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Description</label><textarea className="form-input textarea" value={editForm.description ?? ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">GL Code</label><input className="form-input" value={editForm.gl_code ?? ''} onChange={e => setEditForm({ ...editForm, gl_code: e.target.value })} /></div>
        </Modal>}
        {showApprove && <Modal title="Approve Invoice" onClose={() => setShowApprove(false)} onSubmit={handleApprove}>
          <div className="form-group"><label className="form-label">Approver ID<span className="required">*</span></label><input className="form-input" value={approveForm.approver_id} onChange={e => setApproveForm({ ...approveForm, approver_id: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Notes</label><textarea className="form-input textarea" value={approveForm.notes ?? ''} onChange={e => setApproveForm({ ...approveForm, notes: e.target.value })} /></div>
        </Modal>}
        {showReject && <Modal title="Reject Invoice" onClose={() => setShowReject(false)} onSubmit={handleReject}>
          <div className="form-group"><label className="form-label">Rejector ID<span className="required">*</span></label><input className="form-input" value={rejectForm.rejector_id} onChange={e => setRejectForm({ ...rejectForm, rejector_id: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Reason<span className="required">*</span></label><textarea className="form-input textarea" value={rejectForm.reason} onChange={e => setRejectForm({ ...rejectForm, reason: e.target.value })} /></div>
        </Modal>}
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Invoices</h1>
        <button className="btn btn-primary" onClick={() => { setForm({ vendor_id: '', amount: 0, currency: 'USD', invoice_date: '', due_date: '' }); setShowCreate(true); }}>+ Add Invoice</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group"><label className="filter-label">Search</label><input className="input" placeholder="Invoice # or vendor" value={filters.search ?? ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} /></div>
        <div className="filter-group"><label className="filter-label">Status</label><select className="input" value={filters.status ?? ''} onChange={e => setFilters({ ...filters, status: e.target.value as any || undefined, page: 1 })}><option value="">All</option>{INVOICE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Tier</label><select className="input" value={filters.approval_tier ?? ''} onChange={e => setFilters({ ...filters, approval_tier: e.target.value as any || undefined, page: 1 })}><option value="">All</option>{APPROVAL_TIER_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Vendor</label><select className="input" value={filters.vendor_id ?? ''} onChange={e => setFilters({ ...filters, vendor_id: e.target.value || undefined, page: 1 })}><option value="">All</option>{vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">From</label><input type="date" className="input" value={filters.date_from ?? ''} onChange={e => setFilters({ ...filters, date_from: e.target.value || undefined, page: 1 })} /></div>
        <div className="filter-group"><label className="filter-label">To</label><input type="date" className="input" value={filters.date_to ?? ''} onChange={e => setFilters({ ...filters, date_to: e.target.value || undefined, page: 1 })} /></div>
      </div>
      <div className="card">
        <DataTable data={items} columns={columns} loading={loading} onRowClick={r => navigate(`/invoices/${r.id}`)} emptyMessage="No invoices found." />
        <div className="pagination">
          <div className="pagination-info">Showing {items.length} of {total}</div>
          <div className="pagination-buttons">
            <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page ?? 1) - 1 })}>Prev</button>
            <button className="btn btn-sm btn-secondary" disabled={items.length < (filters.page_size ?? 20)} onClick={() => setFilters({ ...filters, page: (filters.page ?? 1) + 1 })}>Next</button>
          </div>
        </div>
      </div>
      {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}
      {showCreate && <Modal title="Create Invoice" onClose={() => setShowCreate(false)} onSubmit={handleCreate}>
        <div className="form-group"><label className="form-label">Vendor<span className="required">*</span></label><select className="form-input" value={form.vendor_id} onChange={e => setForm({ ...form, vendor_id: e.target.value })}><option value="">Select vendor</option>{vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}</select></div>
        <div className="form-row">
          <div className="form-group"><label className="form-label">Amount<span className="required">*</span></label><input type="number" className="form-input" value={form.amount} onChange={e => setForm({ ...form, amount: Number(e.target.value) })} /></div>
          <div className="form-group"><label className="form-label">Currency</label><input className="form-input" value={form.currency} onChange={e => setForm({ ...form, currency: e.target.value })} /></div>
        </div>
        <div className="form-row">
          <div className="form-group"><label className="form-label">Invoice Date<span className="required">*</span></label><input type="date" className="form-input" value={form.invoice_date} onChange={e => setForm({ ...form, invoice_date: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Due Date<span className="required">*</span></label><input type="date" className="form-input" value={form.due_date} onChange={e => setForm({ ...form, due_date: e.target.value })} /></div>
        </div>
        <div className="form-group"><label className="form-label">External Invoice #</label><input className="form-input" value={form.invoice_number_external ?? ''} onChange={e => setForm({ ...form, invoice_number_external: e.target.value })} /></div>
        <div className="form-group"><label className="form-label">Description</label><textarea className="form-input textarea" value={form.description ?? ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
        <div className="form-group"><label className="form-label">GL Code</label><input className="form-input" value={form.gl_code ?? ''} onChange={e => setForm({ ...form, gl_code: e.target.value })} /></div>
      </Modal>}
      {showEdit && <Modal title="Edit Invoice" onClose={() => setShowEdit(false)} onSubmit={handleUpdate}>
        <div className="form-group"><label className="form-label">Amount</label><input type="number" className="form-input" value={editForm.amount ?? ''} onChange={e => setEditForm({ ...editForm, amount: Number(e.target.value) })} /></div>
        <div className="form-group"><label className="form-label">Due Date</label><input type="date" className="form-input" value={editForm.due_date ?? ''} onChange={e => setEditForm({ ...editForm, due_date: e.target.value })} /></div>
        <div className="form-group"><label className="form-label">Description</label><textarea className="form-input textarea" value={editForm.description ?? ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} /></div>
      </Modal>}
    </div>
  );
}
function Modal({ title, onClose, onSubmit, children }: { title: string; onClose: () => void; onSubmit: () => void; children: React.ReactNode }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header"><h2 className="modal-title">{title}</h2><button className="modal-close" onClick={onClose}>×</button></div>
        <div className="modal-body">{children}</div>
        <div className="modal-footer"><button className="btn btn-secondary" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={onSubmit}>Save</button></div>
      </div>
    </div>
  );
}