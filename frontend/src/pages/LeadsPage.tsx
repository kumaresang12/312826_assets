import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_leads, create_lead, update_lead, delete_lead, assign_lead, list_sales_reps } from '../api-client';
import type { LeadResponse, LeadListParams, LeadCreateRequest, LeadUpdateRequest, SalesRepResponse } from '../types';
import { PRODUCT_CATEGORY_OPTIONS, LEAD_STATUS_OPTIONS, PRIORITY_OPTIONS, BUDGET_RANGE_OPTIONS, PURCHASE_TIMELINE_OPTIONS, SOURCE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const getStatusClass = (s: string) => {
  const map: Record<string, string> = { new: 'pill-gray', assigned: 'pill-blue', contacted: 'pill-yellow', qualified: 'pill-green', disqualified: 'pill-red', converted: 'pill-purple' };
  return map[s] || 'pill-gray';
};
const getPriorityClass = (p: string) => {
  const map: Record<string, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', urgent: 'pill-red' };
  return map[p] || 'pill-gray';
};
export default function LeadsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [leads, setLeads] = useState<LeadResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [salesReps, setSalesReps] = useState<SalesRepResponse[]>([]);
  const [filters, setFilters] = useState<LeadListParams>({
    search: searchParams.get('search') || '',
    product_category: (searchParams.get('product_category') as LeadListParams['product_category']) || undefined,
    status: (searchParams.get('status') as LeadListParams['status']) || undefined,
    priority: (searchParams.get('priority') as LeadListParams['priority']) || undefined,
    assigned_to_id: searchParams.get('assigned_to_id') || undefined,
    created_from: searchParams.get('created_from') || undefined,
    created_to: searchParams.get('created_to') || undefined,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedLead, setSelectedLead] = useState<LeadResponse | null>(null);
  const [createForm, setCreateForm] = useState<LeadCreateRequest>({ email: '', first_name: '', last_name: '', product_category: 'enterprise_software' });
  const [editForm, setEditForm] = useState<LeadUpdateRequest>({});
  const [assignRepId, setAssignRepId] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const loadReps = async () => {
      try {
        const res = await list_sales_reps({ is_active: true, page_size: 100 });
        setSalesReps(res.items);
      } catch (e) { console.error(e); }
    };
    loadReps();
  }, []);
  const loadLeads = async (p: number = page) => {
    setLoading(true);
    try {
      const res = await list_leads({ ...filters, page: p, page_size: 20 });
      setLeads(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadLeads(1); }, [filters]);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const handleFilterChange = (key: keyof LeadListParams, value: string) => {
    const newFilters = { ...filters, [key]: value || undefined };
    setFilters(newFilters);
    const params = new URLSearchParams();
    Object.entries(newFilters).forEach(([k, v]) => { if (v) params.set(k, String(v)); });
    setSearchParams(params);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_lead(createForm);
      setShowCreateModal(false);
      setCreateForm({ email: '', first_name: '', last_name: '', product_category: 'enterprise_software' });
      showToast('Lead created successfully');
      loadLeads(1);
    } catch (e) { showToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleEdit = async () => {
    if (!selectedLead) return;
    setSaving(true);
    try {
      await update_lead(String(selectedLead.id), editForm);
      setShowEditModal(false);
      showToast('Lead updated successfully');
      loadLeads();
    } catch (e) { showToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (lead: LeadResponse) => {
    if (!window.confirm(`Delete lead ${lead.first_name} ${lead.last_name}?`)) return;
    try {
      await delete_lead(String(lead.id));
      showToast('Lead deleted');
      loadLeads();
    } catch (e) { showToast((e as Error).message); }
  };
  const handleAssign = async () => {
    if (!selectedLead || !assignRepId) return;
    setSaving(true);
    try {
      await assign_lead(String(selectedLead.id), assignRepId);
      setShowAssignModal(false);
      showToast('Lead assigned successfully');
      loadLeads();
    } catch (e) { showToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleStatusChange = async (lead: LeadResponse, newStatus: string) => {
    try {
      await update_lead(String(lead.id), { status: newStatus as LeadUpdateRequest['status'] });
      loadLeads();
    } catch (e) { showToast((e as Error).message); }
  };
  const openEditModal = (lead: LeadResponse) => {
    setSelectedLead(lead);
    setEditForm({
      email: lead.email, first_name: lead.first_name, last_name: lead.last_name,
      company_name: lead.company_name || undefined, company_size: lead.company_size || undefined,
      phone: lead.phone || undefined, product_category: lead.product_category,
      budget_range: lead.budget_range || undefined, purchase_timeline: lead.purchase_timeline || undefined,
      status: lead.status, priority: lead.priority, marketing_consent: lead.marketing_consent,
      notes: lead.notes || undefined
    });
    setShowEditModal(true);
  };
  const openAssignModal = (lead: LeadResponse) => {
    setSelectedLead(lead);
    setAssignRepId('');
    setShowAssignModal(true);
  };
  const columns: Column<LeadResponse>[] = [
    { key: 'lead_number', header: 'Lead #' },
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'email', header: 'Email' },
    { key: 'company_name', header: 'Company', render: v => v || '—' },
    { key: 'product_category', header: 'Category', render: v => <span className="pill pill-blue">{String(v).replace(/_/g, ' ')}</span> },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className="inline-select" value={String(v)} onChange={e => handleStatusChange(row, e.target.value)}>
        {LEAD_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
    { key: 'priority', header: 'Priority', render: v => <span className={`pill ${getPriorityClass(String(v))}`}>{String(v)}</span> },
    { key: 'assigned_to_name', header: 'Assigned To', render: v => v || '—' },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={() => navigate(`/leads/${row.id}`)} title="View">👁</button>
        <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
        {!row.assigned_to_id && <button className="icon-btn success" onClick={() => openAssignModal(row)} title="Assign">👤</button>}
        <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑</button>
      </div>
    )}
  ];
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Leads</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Lead</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Name, email, company..." value={filters.search || ''} onChange={e => handleFilterChange('search', e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Category</label>
          <select className="filter-select" value={filters.product_category || ''} onChange={e => handleFilterChange('product_category', e.target.value)}>
            <option value="">All</option>
            {PRODUCT_CATEGORY_OPTIONS.map(o => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {LEAD_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select className="filter-select" value={filters.priority || ''} onChange={e => handleFilterChange('priority', e.target.value)}>
            <option value="">All</option>
            {PRIORITY_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Assigned To</label>
          <select className="filter-select" value={filters.assigned_to_id || ''} onChange={e => handleFilterChange('assigned_to_id', e.target.value)}>
            <option value="">All</option>
            {salesReps.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From</label>
          <input type="date" className="filter-input" value={filters.created_from || ''} onChange={e => handleFilterChange('created_from', e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To</label>
          <input type="date" className="filter-input" value={filters.created_to || ''} onChange={e => handleFilterChange('created_to', e.target.value)} />
        </div>
      </div>
      {loading ? <div className="loading"><div className="spinner" /></div> : leads.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📋</div>
          <div className="empty-state-text">No leads found</div>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>Add Lead</button>
        </div>
      ) : (
        <>
          <DataTable data={leads} columns={columns} />
          <div className="pagination">
            <span className="pagination-info">Showing {leads.length} of {total} leads</span>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => loadLeads(page - 1)}>Previous</button>
              <span style={{ padding: '0 0.5rem' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => loadLeads(page + 1)}>Next</button>
            </div>
          </div>
        </>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Lead</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">First Name</label>
                  <input className="form-input" value={createForm.first_name} onChange={e => setCreateForm({ ...createForm, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Last Name</label>
                  <input className="form-input" value={createForm.last_name} onChange={e => setCreateForm({ ...createForm, last_name: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input type="email" className="form-input" value={createForm.email} onChange={e => setCreateForm({ ...createForm, email: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Company</label>
                  <input className="form-input" value={createForm.company_name || ''} onChange={e => setCreateForm({ ...createForm, company_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Company Size</label>
                  <input type="number" className="form-input" value={createForm.company_size || ''} onChange={e => setCreateForm({ ...createForm, company_size: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" value={createForm.phone || ''} onChange={e => setCreateForm({ ...createForm, phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Product Category</label>
                <select className="form-select" value={createForm.product_category} onChange={e => setCreateForm({ ...createForm, product_category: e.target.value as LeadCreateRequest['product_category'] })}>
                  {PRODUCT_CATEGORY_OPTIONS.map(o => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Budget Range</label>
                  <select className="form-select" value={createForm.budget_range || ''} onChange={e => setCreateForm({ ...createForm, budget_range: e.target.value as LeadCreateRequest['budget_range'] || undefined })}>
                    <option value="">Select...</option>
                    {BUDGET_RANGE_OPTIONS.map(o => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Timeline</label>
                  <select className="form-select" value={createForm.purchase_timeline || ''} onChange={e => setCreateForm({ ...createForm, purchase_timeline: e.target.value as LeadCreateRequest['purchase_timeline'] || undefined })}>
                    <option value="">Select...</option>
                    {PURCHASE_TIMELINE_OPTIONS.map(o => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Source</label>
                <select className="form-select" value={createForm.source || 'website'} onChange={e => setCreateForm({ ...createForm, source: e.target.value as LeadCreateRequest['source'] })}>
                  {SOURCE_OPTIONS.map(o => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={createForm.notes || ''} onChange={e => setCreateForm({ ...createForm, notes: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={createForm.marketing_consent || false} onChange={e => setCreateForm({ ...createForm, marketing_consent: e.target.checked })} />
                  Marketing consent
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>{saving ? 'Saving...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && selectedLead && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Lead</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input className="form-input" value={editForm.first_name || ''} onChange={e => setEditForm({ ...editForm, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input className="form-input" value={editForm.last_name || ''} onChange={e => setEditForm({ ...editForm, last_name: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={editForm.email || ''} onChange={e => setEditForm({ ...editForm, email: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Company</label>
                  <input className="form-input" value={editForm.company_name || ''} onChange={e => setEditForm({ ...editForm, company_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Company Size</label>
                  <input type="number" className="form-input" value={editForm.company_size || ''} onChange={e => setEditForm({ ...editForm, company_size: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" value={editForm.phone || ''} onChange={e => setEditForm({ ...editForm, phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Product Category</label>
                <select className="form-select" value={editForm.product_category || ''} onChange={e => setEditForm({ ...editForm, product_category: e.target.value as LeadUpdateRequest['product_category'] })}>
                  {PRODUCT_CATEGORY_OPTIONS.map(o => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as LeadUpdateRequest['status'] })}>
                    {LEAD_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-select" value={editForm.priority || ''} onChange={e => setEditForm({ ...editForm, priority: e.target.value as LeadUpdateRequest['priority'] })}>
                    {PRIORITY_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Budget Range</label>
                  <select className="form-select" value={editForm.budget_range || ''} onChange={e => setEditForm({ ...editForm, budget_range: e.target.value as LeadUpdateRequest['budget_range'] || undefined })}>
                    <option value="">Select...</option>
                    {BUDGET_RANGE_OPTIONS.map(o => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Timeline</label>
                  <select className="form-select" value={editForm.purchase_timeline || ''} onChange={e => setEditForm({ ...editForm, purchase_timeline: e.target.value as LeadUpdateRequest['purchase_timeline'] || undefined })}>
                    <option value="">Select...</option>
                    {PURCHASE_TIMELINE_OPTIONS.map(o => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm({ ...editForm, notes: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={editForm.marketing_consent || false} onChange={e => setEditForm({ ...editForm, marketing_consent: e.target.checked })} />
                  Marketing consent
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showAssignModal && selectedLead && (
        <div className="modal-overlay" onClick={() => setShowAssignModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Assign Lead</h2>
              <button className="modal-close" onClick={() => setShowAssignModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem' }}>Assign <strong>{selectedLead.first_name} {selectedLead.last_name}</strong> to a sales rep:</p>
              <div className="form-group">
                <label className="form-label required">Sales Rep</label>
                <select className="form-select" value={assignRepId} onChange={e => setAssignRepId(e.target.value)}>
                  <option value="">Select...</option>
                  {salesReps.map(r => <option key={r.id} value={r.id}>{r.name} ({r.active_leads_count}/{r.max_active_leads})</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAssignModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAssign} disabled={saving || !assignRepId}>{saving ? 'Assigning...' : 'Assign'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}