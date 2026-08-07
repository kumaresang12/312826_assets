import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_leads, create_lead, update_lead, delete_lead, reassign_lead, list_sales_reps } from '../api-client';
import type { LeadResponse, LeadCreate, LeadUpdate, LeadListParams, SalesRepResponse, ReassignRequest } from '../types';
import { LEAD_STATUS_OPTIONS, PRODUCT_CATEGORY_OPTIONS, PRIORITY_OPTIONS, LEAD_SOURCE_OPTIONS, BUDGET_RANGE_OPTIONS, PURCHASE_TIMELINE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function LeadsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [leads, setLeads] = useState<LeadResponse[]>([]);
  const [salesReps, setSalesReps] = useState<SalesRepResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<LeadListParams>({
    status: searchParams.get('status') as LeadListParams['status'] || undefined,
    page: 1,
    page_size: 20
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showReassignModal, setShowReassignModal] = useState(false);
  const [selectedLead, setSelectedLead] = useState<LeadResponse | null>(null);
  const [createForm, setCreateForm] = useState<LeadCreate>({ first_name: '', last_name: '', email: '', product_category: 'enterprise_software' });
  const [editForm, setEditForm] = useState<LeadUpdate>({});
  const [reassignForm, setReassignForm] = useState<ReassignRequest>({ sales_rep_id: '' });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: LeadListParams = filters) => {
    setLoading(true);
    setError(null);
    try {
      const [leadsRes, repsRes] = await Promise.all([list_leads(params), list_sales_reps({ is_active: true, page_size: 100 })]);
      setLeads(leadsRes.items);
      setTotal(leadsRes.total);
      setPage(leadsRes.page);
      setTotalPages(leadsRes.total_pages);
      setSalesReps(repsRes.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: value || undefined, page: 1 })), 300));
  };
  const handleCreate = async () => {
    try {
      const created = await create_lead(createForm);
      setLeads(prev => [created, ...prev]);
      setShowCreateModal(false);
      setCreateForm({ first_name: '', last_name: '', email: '', product_category: 'enterprise_software' });
      setToast('Lead created successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleEdit = async () => {
    if (!selectedLead) return;
    try {
      const updated = await update_lead(selectedLead.id, editForm);
      setLeads(prev => prev.map(l => l.id === updated.id ? updated : l));
      setShowEditModal(false);
      setSelectedLead(null);
      setToast('Lead updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (lead: LeadResponse) => {
    if (!window.confirm(`Delete lead ${lead.first_name} ${lead.last_name}?`)) return;
    try {
      await delete_lead(lead.id);
      setLeads(prev => prev.filter(l => l.id !== lead.id));
      setToast('Lead deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleReassign = async () => {
    if (!selectedLead || !reassignForm.sales_rep_id) return;
    try {
      const updated = await reassign_lead(selectedLead.id, reassignForm);
      setLeads(prev => prev.map(l => l.id === updated.id ? updated : l));
      setShowReassignModal(false);
      setSelectedLead(null);
      setReassignForm({ sales_rep_id: '' });
      setToast('Lead reassigned');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (lead: LeadResponse) => {
    setSelectedLead(lead);
    setEditForm({ first_name: lead.first_name, last_name: lead.last_name, phone: lead.phone, company_name: lead.company_name, company_size: lead.company_size, job_title: lead.job_title, product_category: lead.product_category, status: lead.status, budget_range: lead.budget_range, purchase_timeline: lead.purchase_timeline, notes: lead.notes, marketing_consent: lead.marketing_consent });
    setShowEditModal(true);
  };
  const openReassign = (lead: LeadResponse) => {
    setSelectedLead(lead);
    setReassignForm({ sales_rep_id: '' });
    setShowReassignModal(true);
  };
  const columns: Column<LeadResponse>[] = [
    { key: 'lead_number', header: 'Lead #' },
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'email', header: 'Email' },
    { key: 'company_name', header: 'Company' },
    { key: 'product_category', header: 'Product', render: v => <span style={{ fontSize: '0.75rem' }}>{String(v).replace(/_/g, ' ')}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'priority', header: 'Priority', render: v => <span className={`badge badge-${String(v).toLowerCase()}`}>{String(v)}</span> },
    { key: 'assigned_to_name', header: 'Assigned To', render: v => v || '-' },
    { key: 'sla_deadline', header: 'SLA Deadline', render: (v, row) => v ? <span className={row.is_sla_breached ? 'sla-breached' : ''}>{new Date(String(v)).toLocaleDateString()}</span> : '-' },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/leads/${row.id}`)}>View</button>
        <button className="btn btn-sm btn-icon btn-secondary" onClick={() => openEdit(row)}>✏️</button>
        <button className="btn btn-sm btn-icon btn-secondary" onClick={() => openReassign(row)}>🔄</button>
        <button className="btn btn-sm btn-icon btn-danger" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Leads ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Lead</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Name, email, company..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as LeadListParams['status'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {LEAD_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Product</label>
          <select className="select" value={filters.product_category || ''} onChange={e => setFilters(f => ({ ...f, product_category: e.target.value as LeadListParams['product_category'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {PRODUCT_CATEGORY_OPTIONS.map(p => <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select className="select" value={filters.priority || ''} onChange={e => setFilters(f => ({ ...f, priority: e.target.value as LeadListParams['priority'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Assigned To</label>
          <select className="select" value={filters.assigned_to_id || ''} onChange={e => setFilters(f => ({ ...f, assigned_to_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All</option>
            {salesReps.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </div>
      </div>
      {loading ? <div className="loading">Loading leads...</div> : error ? <div className="empty-state"><p>{error}</p></div> : leads.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-title">No leads found</div>
          <p>Add your first lead to get started</p>
          <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => setShowCreateModal(true)}>+ Add Lead</button>
        </div>
      ) : (
        <>
          <DataTable<LeadResponse> data={leads} columns={columns} />
          <div className="pagination">
            <button className="btn btn-sm btn-secondary" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <button className="btn btn-sm btn-secondary" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        </>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">New Lead</h2><button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">First Name</label><input className="form-input" value={createForm.first_name} onChange={e => setCreateForm(f => ({ ...f, first_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Last Name</label><input className="form-input" value={createForm.last_name} onChange={e => setCreateForm(f => ({ ...f, last_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Email</label><input className="form-input" type="email" value={createForm.email} onChange={e => setCreateForm(f => ({ ...f, email: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={createForm.phone || ''} onChange={e => setCreateForm(f => ({ ...f, phone: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Company</label><input className="form-input" value={createForm.company_name || ''} onChange={e => setCreateForm(f => ({ ...f, company_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Company Size</label><input className="form-input" type="number" value={createForm.company_size || ''} onChange={e => setCreateForm(f => ({ ...f, company_size: e.target.value ? Number(e.target.value) : undefined }))} /></div>
              <div className="form-group"><label className="form-label">Job Title</label><input className="form-input" value={createForm.job_title || ''} onChange={e => setCreateForm(f => ({ ...f, job_title: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Product Category</label><select className="form-select" value={createForm.product_category} onChange={e => setCreateForm(f => ({ ...f, product_category: e.target.value as LeadCreate['product_category'] }))}>{PRODUCT_CATEGORY_OPTIONS.map(p => <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Lead Source</label><select className="form-select" value={createForm.lead_source || ''} onChange={e => setCreateForm(f => ({ ...f, lead_source: e.target.value as LeadCreate['lead_source'] || undefined }))}><option value="">Select...</option>{LEAD_SOURCE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Budget Range</label><select className="form-select" value={createForm.budget_range || ''} onChange={e => setCreateForm(f => ({ ...f, budget_range: e.target.value as LeadCreate['budget_range'] || undefined }))}><option value="">Select...</option>{BUDGET_RANGE_OPTIONS.map(b => <option key={b} value={b}>{b.replace(/_/g, ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Purchase Timeline</label><select className="form-select" value={createForm.purchase_timeline || ''} onChange={e => setCreateForm(f => ({ ...f, purchase_timeline: e.target.value as LeadCreate['purchase_timeline'] || undefined }))}><option value="">Select...</option>{PURCHASE_TIMELINE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={createForm.notes || ''} onChange={e => setCreateForm(f => ({ ...f, notes: e.target.value }))} /></div>
              <div className="form-group"><label className="form-checkbox-group"><input type="checkbox" checked={createForm.marketing_consent || false} onChange={e => setCreateForm(f => ({ ...f, marketing_consent: e.target.checked }))} /> Marketing Consent</label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Create Lead</button></div>
          </div>
        </div>
      )}
      {showEditModal && selectedLead && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Lead</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Email (read-only)</label><input className="form-input" value={selectedLead.email} disabled /></div>
              <div className="form-group"><label className="form-label">First Name</label><input className="form-input" value={editForm.first_name || ''} onChange={e => setEditForm(f => ({ ...f, first_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Last Name</label><input className="form-input" value={editForm.last_name || ''} onChange={e => setEditForm(f => ({ ...f, last_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={editForm.phone || ''} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Company</label><input className="form-input" value={editForm.company_name || ''} onChange={e => setEditForm(f => ({ ...f, company_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Company Size</label><input className="form-input" type="number" value={editForm.company_size || ''} onChange={e => setEditForm(f => ({ ...f, company_size: e.target.value ? Number(e.target.value) : undefined }))} /></div>
              <div className="form-group"><label className="form-label">Job Title</label><input className="form-input" value={editForm.job_title || ''} onChange={e => setEditForm(f => ({ ...f, job_title: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Product Category</label><select className="form-select" value={editForm.product_category || ''} onChange={e => setEditForm(f => ({ ...f, product_category: e.target.value as LeadUpdate['product_category'] }))}>{PRODUCT_CATEGORY_OPTIONS.map(p => <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as LeadUpdate['status'] }))}>{LEAD_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Budget Range</label><select className="form-select" value={editForm.budget_range || ''} onChange={e => setEditForm(f => ({ ...f, budget_range: e.target.value as LeadUpdate['budget_range'] || undefined }))}><option value="">Select...</option>{BUDGET_RANGE_OPTIONS.map(b => <option key={b} value={b}>{b.replace(/_/g, ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Purchase Timeline</label><select className="form-select" value={editForm.purchase_timeline || ''} onChange={e => setEditForm(f => ({ ...f, purchase_timeline: e.target.value as LeadUpdate['purchase_timeline'] || undefined }))}><option value="">Select...</option>{PURCHASE_TIMELINE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))} /></div>
              <div className="form-group"><label className="form-checkbox-group"><input type="checkbox" checked={editForm.marketing_consent || false} onChange={e => setEditForm(f => ({ ...f, marketing_consent: e.target.checked }))} /> Marketing Consent</label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEdit}>Save Changes</button></div>
          </div>
        </div>
      )}
      {showReassignModal && selectedLead && (
        <div className="modal-overlay" onClick={() => setShowReassignModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Reassign Lead</h2><button className="modal-close" onClick={() => setShowReassignModal(false)}>×</button></div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem' }}>Reassigning: <strong>{selectedLead.first_name} {selectedLead.last_name}</strong></p>
              <div className="form-group"><label className="form-label required">New Sales Rep</label><select className="form-select" value={reassignForm.sales_rep_id} onChange={e => setReassignForm(f => ({ ...f, sales_rep_id: e.target.value }))}><option value="">Select...</option>{salesReps.map(r => <option key={r.id} value={r.id}>{r.name} ({r.team})</option>)}</select></div>
              <div className="form-group"><label className="form-label">Reason</label><textarea className="form-textarea" value={reassignForm.reason || ''} onChange={e => setReassignForm(f => ({ ...f, reason: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowReassignModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleReassign} disabled={!reassignForm.sales_rep_id}>Reassign</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}