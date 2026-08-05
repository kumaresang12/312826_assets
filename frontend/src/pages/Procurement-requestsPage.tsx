import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_procurement_requests, create_procurement_request, update_procurement_request, delete_procurement_request, list_vendors } from '../api-client';
import type { ProcurementRequestResponse, ProcurementRequestCreate, ProcurementRequestUpdate, ProcurementRequestListParams, VendorResponse } from '../types';
import { REQUEST_STATUS_OPTIONS, CATEGORY_OPTIONS, PRIORITY_OPTIONS } from '../types';
function formatCurrency(n: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
}
function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function getStatusPill(status: string): string {
  const map: Record<string, string> = {
    draft: 'pill-gray', submitted: 'pill-blue', pending_approval: 'pill-yellow',
    approved: 'pill-green', rejected: 'pill-red', cancelled: 'pill-gray'
  };
  return map[status] || 'pill-gray';
}
function getPriorityPill(priority: string): string {
  const map: Record<string, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', urgent: 'pill-red' };
  return map[priority] || 'pill-gray';
}
export default function ProcurementRequestsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<ProcurementRequestResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ProcurementRequestListParams>({});
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ProcurementRequestResponse | null>(null);
  const [vendors, setVendors] = useState<VendorResponse[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [form, setForm] = useState<ProcurementRequestCreate>({
    title: '', category: 'hardware', estimated_amount: 0, budget_code: '',
    business_justification: '', requestor_name: '', requestor_email: '', department: ''
  });
  useEffect(() => {
    const loadVendors = async () => {
      try {
        const res = await list_vendors({ status: 'active', page_size: 100 });
        setVendors(res.items);
      } catch (e) { console.error(e); }
    };
    loadVendors();
  }, []);
  useEffect(() => {
    loadData();
  }, [filters, page]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_procurement_requests({ ...filters, page, page_size: 20 });
      setItems(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined }));
      setPage(1);
    }, 300));
  };
  const handleFilterChange = (key: keyof ProcurementRequestListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined }));
    setPage(1);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({
      title: '', category: 'hardware', estimated_amount: 0, budget_code: '',
      business_justification: '', requestor_name: '', requestor_email: '', department: ''
    });
    setShowModal(true);
  };
  const openEdit = (item: ProcurementRequestResponse) => {
    setEditItem(item);
    setForm({
      title: item.title,
      description: item.description || '',
      category: item.category,
      priority: item.priority,
      estimated_amount: item.estimated_amount,
      budget_code: item.budget_code,
      business_justification: item.business_justification,
      requestor_name: item.requestor_name,
      requestor_email: item.requestor_email,
      department: item.department,
      vendor_id: item.vendor_id,
      needed_by_date: item.needed_by_date
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editItem) {
        const update: ProcurementRequestUpdate = {
          title: form.title, description: form.description, category: form.category,
          priority: form.priority, estimated_amount: form.estimated_amount,
          budget_code: form.budget_code, business_justification: form.business_justification,
          vendor_id: form.vendor_id, needed_by_date: form.needed_by_date
        };
        await update_procurement_request(editItem.id, update);
        setToast('Request updated');
      } else {
        await create_procurement_request(form);
        setToast('Request created');
      }
      setShowModal(false);
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (item: ProcurementRequestResponse) => {
    if (!window.confirm(`Delete request "${item.title}"?`)) return;
    try {
      await delete_procurement_request(item.id);
      setToast('Request deleted');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<ProcurementRequestResponse>[] = [
    { key: 'request_number', header: 'Request #' },
    { key: 'title', header: 'Title' },
    { key: 'category', header: 'Category', render: v => <span className="pill pill-blue">{String(v)}</span> },
    { key: 'priority', header: 'Priority', render: v => <span className={`pill ${getPriorityPill(String(v))}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${getStatusPill(String(v))}`}>{String(v)}</span> },
    { key: 'estimated_amount', header: 'Amount', render: v => formatCurrency(Number(v)) },
    { key: 'requestor_name', header: 'Requestor' },
    { key: 'department', header: 'Department' },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Procurement Requests</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Request</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" onChange={e => handleFilterChange('status', e.target.value)}>
          <option value="">All Status</option>
          {REQUEST_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" onChange={e => handleFilterChange('category', e.target.value)}>
          <option value="">All Categories</option>
          {CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="filter-select" onChange={e => handleFilterChange('priority', e.target.value)}>
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      {loading ? <div className="loading">Loading...</div> : (
        <>
          <DataTable
            data={items}
            columns={columns}
            actions={row => (
              <>
                <button className="icon-btn" onClick={() => navigate(`/requests/${row.id}`)}>👁️</button>
                {row.status === 'draft' && (
                  <>
                    <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
                    <button className="icon-btn danger" onClick={() => handleDelete(row)}>🗑️</button>
                  </>
                )}
              </>
            )}
          />
          <div className="pagination">
            <div className="pagination-info">Showing {items.length} of {total} items</div>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
              <span style={{ padding: '0 0.5rem' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Request' : 'New Procurement Request'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title <span className="required">*</span></label>
                  <input className="form-input" required value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Category <span className="required">*</span></label>
                    <select className="form-select" required value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value as typeof form.category }))}>
                      {CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Priority</label>
                    <select className="form-select" value={form.priority || 'medium'} onChange={e => setForm(f => ({ ...f, priority: e.target.value as typeof form.priority }))}>
                      {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Estimated Amount <span className="required">*</span></label>
                    <input type="number" step="0.01" className="form-input" required value={form.estimated_amount} onChange={e => setForm(f => ({ ...f, estimated_amount: parseFloat(e.target.value) || 0 }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Budget Code <span className="required">*</span></label>
                    <input className="form-input" required value={form.budget_code} onChange={e => setForm(f => ({ ...f, budget_code: e.target.value }))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Business Justification <span className="required">*</span> (min 50 chars)</label>
                  <textarea className="form-textarea" required minLength={50} value={form.business_justification} onChange={e => setForm(f => ({ ...f, business_justification: e.target.value }))} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Requestor Name <span className="required">*</span></label>
                    <input className="form-input" required value={form.requestor_name} onChange={e => setForm(f => ({ ...f, requestor_name: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Requestor Email <span className="required">*</span></label>
                    <input type="email" className="form-input" required value={form.requestor_email} onChange={e => setForm(f => ({ ...f, requestor_email: e.target.value }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Department <span className="required">*</span></label>
                    <input className="form-input" required value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Preferred Vendor</label>
                    <select className="form-select" value={form.vendor_id || ''} onChange={e => setForm(f => ({ ...f, vendor_id: e.target.value || null }))}>
                      <option value="">Select Vendor</option>
                      {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Needed By Date</label>
                  <input type="date" className="form-input" value={form.needed_by_date || ''} onChange={e => setForm(f => ({ ...f, needed_by_date: e.target.value || null }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editItem ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}