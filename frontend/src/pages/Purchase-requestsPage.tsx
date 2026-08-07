import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_purchase_requests, create_purchase_request, update_purchase_request, delete_purchase_request, list_cost_centers } from '../api-client';
import type { PurchaseRequestResponse, PurchaseRequestCreate, PurchaseRequestUpdate, PurchaseRequestListParams, CostCenterResponse, LineItemInput } from '../types';
import { PR_STATUS_OPTIONS, REQUEST_TYPE_OPTIONS, PRIORITY_OPTIONS } from '../types';
const statusColor: Record<string, string> = { DRAFT: 'pill-gray', PENDING_APPROVAL: 'pill-yellow', APPROVED: 'pill-green', REJECTED: 'pill-red', CANCELLED: 'pill-gray' };
const priorityColor: Record<string, string> = { CRITICAL: 'pill-red', HIGH: 'pill-orange', MEDIUM: 'pill-yellow', LOW: 'pill-blue' };
const formatCurrency = (val: number) => `$${val.toFixed(2)}`;
const formatDate = (val: string) => new Date(val).toLocaleDateString();
export default function PurchaseRequestsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<PurchaseRequestResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PurchaseRequestListParams>({ page: 1, page_size: 20 });
  const [costCenters, setCostCenters] = useState<CostCenterResponse[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<PurchaseRequestResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState<PurchaseRequestCreate>({
    title: '', requester_name: '', requester_email: '', department: '',
    request_type: 'OPERATIONAL', priority: 'MEDIUM', cost_center_id: '', business_justification: '',
    needed_by_date: '', line_items: [{ description: '', category: '', quantity: 1, unit_cost: 0 }]
  });
  useEffect(() => {
    const load = async () => {
      try {
        const [ccRes] = await Promise.all([list_cost_centers({ is_active: true, page_size: 100 })]);
        setCostCenters(ccRes.items);
      } catch (e) { console.error(e); }
    };
    load();
  }, []);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await list_purchase_requests(filters);
        setItems(res.items);
        setTotal(res.total);
      } catch (e) { showToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [filters]);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const openCreate = () => {
    setEditItem(null);
    setForm({
      title: '', requester_name: '', requester_email: '', department: '',
      request_type: 'OPERATIONAL', priority: 'MEDIUM', cost_center_id: costCenters[0]?.id || '',
      business_justification: '', needed_by_date: '',
      line_items: [{ description: '', category: '', quantity: 1, unit_cost: 0 }]
    });
    setShowModal(true);
  };
  const openEdit = (item: PurchaseRequestResponse) => {
    setEditItem(item);
    setForm({
      title: item.title, requester_name: item.requester_name, requester_email: item.requester_email,
      department: item.department, request_type: item.request_type, priority: item.priority,
      cost_center_id: item.cost_center_id, business_justification: item.business_justification,
      needed_by_date: item.needed_by_date || '',
      line_items: item.line_items.map(li => ({ description: li.description, category: li.category, quantity: li.quantity, unit_cost: li.unit_cost }))
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editItem) {
        const updateData: PurchaseRequestUpdate = {
          title: form.title, request_type: form.request_type, priority: form.priority,
          cost_center_id: form.cost_center_id, business_justification: form.business_justification,
          needed_by_date: form.needed_by_date || undefined, line_items: form.line_items
        };
        const updated = await update_purchase_request(editItem.id, updateData);
        setItems(prev => prev.map(i => i.id === updated.id ? updated : i));
        showToast('Request updated');
      } else {
        const created = await create_purchase_request({ ...form, needed_by_date: form.needed_by_date || undefined });
        setItems(prev => [created, ...prev]);
        setTotal(t => t + 1);
        showToast('Request created');
      }
      setShowModal(false);
    } catch (e) { showToast((e as Error).message); }
  };
  const handleDelete = async (item: PurchaseRequestResponse) => {
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    try {
      await delete_purchase_request(item.id);
      setItems(prev => prev.filter(i => i.id !== item.id));
      setTotal(t => t - 1);
      showToast('Request deleted');
    } catch (e) { showToast((e as Error).message); }
  };
  const addLineItem = () => setForm(f => ({ ...f, line_items: [...f.line_items, { description: '', category: '', quantity: 1, unit_cost: 0 }] }));
  const removeLineItem = (idx: number) => setForm(f => ({ ...f, line_items: f.line_items.filter((_, i) => i !== idx) }));
  const updateLineItem = (idx: number, field: keyof LineItemInput, value: string | number) => {
    setForm(f => ({ ...f, line_items: f.line_items.map((li, i) => i === idx ? { ...li, [field]: value } : li) }));
  };
  const columns: Column<PurchaseRequestResponse>[] = [
    { key: 'pr_number', header: 'PR #' },
    { key: 'title', header: 'Title' },
    { key: 'requester_name', header: 'Requester' },
    { key: 'department', header: 'Department' },
    { key: 'request_type', header: 'Type', render: v => <span className="pill pill-gray">{String(v)}</span> },
    { key: 'priority', header: 'Priority', render: v => <span className={`pill ${priorityColor[String(v)]}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusColor[String(v)]}`}>{String(v)}</span> },
    { key: 'total_amount', header: 'Amount', render: v => <span className="currency">{formatCurrency(Number(v))}</span> },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Purchase Requests</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Request</button>
      </div>
      <div className="card">
        <div className="filters">
          <input className="filter-input" placeholder="Search..." value={filters.search || ''} onChange={e => setFilters(f => ({ ...f, search: e.target.value, page: 1 }))} />
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as typeof f.status || undefined, page: 1 }))}>
            <option value="">All Status</option>
            {PR_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="filter-select" value={filters.request_type || ''} onChange={e => setFilters(f => ({ ...f, request_type: e.target.value as typeof f.request_type || undefined, page: 1 }))}>
            <option value="">All Types</option>
            {REQUEST_TYPE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="filter-select" value={filters.priority || ''} onChange={e => setFilters(f => ({ ...f, priority: e.target.value as typeof f.priority || undefined, page: 1 }))}>
            <option value="">All Priority</option>
            {PRIORITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        {loading ? <div className="loading">Loading...</div> : items.length === 0 ? (
          <div className="empty-state"><p>No purchase requests found.</p><button className="btn btn-primary" onClick={openCreate}>Create Request</button></div>
        ) : (
          <DataTable data={items} columns={columns} onRowClick={row => navigate(`/purchase-requests/${row.id}`)}
            actions={row => (
              <div className="actions">
                <button className="icon-btn" title="Edit" onClick={() => openEdit(row)}>✏️</button>
                <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(row)}>🗑️</button>
              </div>
            )} />
        )}
        {total > (filters.page_size || 20) && (
          <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
            <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
            <span style={{ padding: '0.5rem' }}>Page {filters.page} of {Math.ceil(total / (filters.page_size || 20))}</span>
            <button className="btn btn-secondary" disabled={(filters.page || 1) * (filters.page_size || 20) >= total} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editItem ? 'Edit Request' : 'New Request'}</h2><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label">Title <span className="required">*</span></label><input className="form-input" required value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></div>
                {!editItem && (
                  <>
                    <div className="form-group"><label className="form-label">Requester Name <span className="required">*</span></label><input className="form-input" required value={form.requester_name} onChange={e => setForm(f => ({ ...f, requester_name: e.target.value }))} /></div>
                    <div className="form-group"><label className="form-label">Requester Email <span className="required">*</span></label><input className="form-input" type="email" required value={form.requester_email} onChange={e => setForm(f => ({ ...f, requester_email: e.target.value }))} /></div>
                    <div className="form-group"><label className="form-label">Department <span className="required">*</span></label><input className="form-input" required value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} /></div>
                  </>
                )}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group"><label className="form-label">Type <span className="required">*</span></label><select className="form-select" value={form.request_type} onChange={e => setForm(f => ({ ...f, request_type: e.target.value as typeof f.request_type }))}>{REQUEST_TYPE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                  <div className="form-group"><label className="form-label">Priority <span className="required">*</span></label><select className="form-select" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value as typeof f.priority }))}>{PRIORITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group"><label className="form-label">Cost Center <span className="required">*</span></label><select className="form-select" required value={form.cost_center_id} onChange={e => setForm(f => ({ ...f, cost_center_id: e.target.value }))}><option value="">Select...</option>{costCenters.map(cc => <option key={cc.id} value={cc.id}>{cc.code} - {cc.name}</option>)}</select></div>
                  <div className="form-group"><label className="form-label">Needed By</label><input className="form-input" type="date" value={form.needed_by_date} onChange={e => setForm(f => ({ ...f, needed_by_date: e.target.value }))} /></div>
                </div>
                <div className="form-group"><label className="form-label">Business Justification <span className="required">*</span></label><textarea className="form-textarea" required value={form.business_justification} onChange={e => setForm(f => ({ ...f, business_justification: e.target.value }))} /></div>
                <div className="form-group">
                  <label className="form-label">Line Items <span className="required">*</span></label>
                  <div className="line-items-section">
                    {form.line_items.map((li, idx) => (
                      <div key={idx} className="line-item">
                        <div className="form-group"><label className="form-label">Description</label><input className="form-input" required value={li.description} onChange={e => updateLineItem(idx, 'description', e.target.value)} /></div>
                        <div className="form-group"><label className="form-label">Category</label><input className="form-input" required value={li.category} onChange={e => updateLineItem(idx, 'category', e.target.value)} /></div>
                        <div className="form-group"><label className="form-label">Qty</label><input className="form-input" type="number" min={1} required value={li.quantity} onChange={e => updateLineItem(idx, 'quantity', Number(e.target.value))} /></div>
                        <div className="form-group"><label className="form-label">Unit Cost</label><input className="form-input" type="number" step="0.01" min={0.01} required value={li.unit_cost} onChange={e => updateLineItem(idx, 'unit_cost', Number(e.target.value))} /></div>
                        <button type="button" className="icon-btn danger" onClick={() => removeLineItem(idx)} disabled={form.line_items.length === 1}>🗑️</button>
                      </div>
                    ))}
                    <button type="button" className="btn btn-secondary btn-sm" onClick={addLineItem}>+ Add Item</button>
                  </div>
                </div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button type="submit" className="btn btn-primary">{editItem ? 'Update' : 'Create'}</button></div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}