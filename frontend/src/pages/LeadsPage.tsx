import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_leads, create_lead, update_lead, delete_lead } from '../api-client';
import type { LeadResponse, LeadCreate, LeadUpdate, LeadListParams } from '../types';
import { SEGMENT_OPTIONS, SOURCE_OPTIONS, LEAD_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function LeadsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [leads, setLeads] = useState<LeadResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<LeadListParams>({
    search: '',
    segment: undefined,
    source: undefined,
    status: undefined,
    min_score: undefined,
    max_score: undefined,
    page: 1,
    page_size: 20
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingLead, setEditingLead] = useState<LeadResponse | null>(null);
  const [createForm, setCreateForm] = useState<LeadCreate>({ email: '', source: 'LC-01' });
  const [editForm, setEditForm] = useState<LeadUpdate>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const minScore = searchParams.get('min_score');
    if (minScore) {
      setFilters(f => ({ ...f, min_score: Number(minScore) }));
    }
  }, [searchParams]);
  const loadLeads = async (params: LeadListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_leads(params);
      setLeads(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadLeads(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    if (!createForm.email) { setToast('Email is required'); return; }
    setSubmitting(true);
    try {
      await create_lead(createForm);
      setToast('Lead created successfully');
      setShowCreateModal(false);
      setCreateForm({ email: '', source: 'LC-01' });
      loadLeads(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = (lead: LeadResponse) => {
    setEditingLead(lead);
    setEditForm({
      first_name: lead.first_name,
      last_name: lead.last_name,
      company_name: lead.company_name,
      phone: lead.phone,
      job_title: lead.job_title,
      status: lead.status,
      assigned_to: lead.assigned_to || '',
      gdpr_consent: lead.gdpr_consent,
      ccpa_do_not_sell: lead.ccpa_do_not_sell
    });
    setShowEditModal(true);
  };
  const handleUpdate = async () => {
    if (!editingLead) return;
    setSubmitting(true);
    try {
      await update_lead(editingLead.id, editForm);
      setToast('Lead updated successfully');
      setShowEditModal(false);
      setEditingLead(null);
      loadLeads(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (lead: LeadResponse) => {
    if (!window.confirm(`Delete lead "${lead.email}"?`)) return;
    try {
      await delete_lead(lead.id);
      setToast('Lead deleted');
      loadLeads(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const renderScore = (value: LeadResponse[keyof LeadResponse], row: LeadResponse) => {
    const score = row.score;
    const cls = score < 30 ? 'score-low' : score < 60 ? 'score-mid' : 'score-high';
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="score-bar"><div className={`score-fill ${cls}`} style={{ width: `${score}%` }}></div></div>
        <span>{score}</span>
      </div>
    );
  };
  const columns: Column<LeadResponse>[] = [
    { key: 'email', header: 'Email' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'company_name', header: 'Company' },
    { key: 'score', header: 'Score', render: renderScore },
    { key: 'segment', header: 'Segment', render: (_, row) => <span className={`pill segment-${row.segment}`}>{row.segment}</span> },
    { key: 'source', header: 'Source', render: (_, row) => <span className={`pill source-${row.source}`}>{row.source}</span> },
    { key: 'status', header: 'Status', render: (_, row) => <span className={`pill pill-${row.status}`}>{row.status}</span> },
    { key: 'created_at', header: 'Created', render: (_, row) => new Date(row.created_at).toLocaleDateString() }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Leads ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Lead</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Name, email, company..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Segment</label>
          <select className="filter-select" value={filters.segment || ''} onChange={e => setFilters(f => ({ ...f, segment: e.target.value as LeadListParams['segment'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {SEGMENT_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Source</label>
          <select className="filter-select" value={filters.source || ''} onChange={e => setFilters(f => ({ ...f, source: e.target.value as LeadListParams['source'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {SOURCE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as LeadListParams['status'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {LEAD_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Min Score</label>
          <input type="number" className="filter-input" style={{ width: '80px' }} min="0" max="100" value={filters.min_score ?? ''} onChange={e => setFilters(f => ({ ...f, min_score: e.target.value ? Number(e.target.value) : undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Max Score</label>
          <input type="number" className="filter-input" style={{ width: '80px' }} min="0" max="100" value={filters.max_score ?? ''} onChange={e => setFilters(f => ({ ...f, max_score: e.target.value ? Number(e.target.value) : undefined, page: 1 }))} />
        </div>
      </div>
      {loading ? <div className="loading"><div className="spinner"></div>Loading...</div> : error ? <div className="empty-state"><p>Error: {error}</p></div> : (
        <>
          <DataTable<LeadResponse> data={leads} columns={columns} keyField="id" onView={lead => navigate(`/leads/${lead.id}`)} onEdit={handleEdit} onDelete={handleDelete} />
          <div className="pagination">
            <div className="pagination-info">Page {page} of {totalPages} ({total} total)</div>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        </>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Lead</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input type="email" className="form-input" value={createForm.email} onChange={e => setCreateForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input type="text" className="form-input" value={createForm.first_name || ''} onChange={e => setCreateForm(f => ({ ...f, first_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input type="text" className="form-input" value={createForm.last_name || ''} onChange={e => setCreateForm(f => ({ ...f, last_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Company</label>
                <input type="text" className="form-input" value={createForm.company_name || ''} onChange={e => setCreateForm(f => ({ ...f, company_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input type="text" className="form-input" value={createForm.phone || ''} onChange={e => setCreateForm(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Job Title</label>
                <input type="text" className="form-input" value={createForm.job_title || ''} onChange={e => setCreateForm(f => ({ ...f, job_title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Source</label>
                <select className="form-select" value={createForm.source} onChange={e => setCreateForm(f => ({ ...f, source: e.target.value as LeadCreate['source'] }))}>
                  {SOURCE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-checkbox"><input type="checkbox" checked={createForm.gdpr_consent || false} onChange={e => setCreateForm(f => ({ ...f, gdpr_consent: e.target.checked }))} />GDPR Consent</label>
              </div>
              <div className="form-group">
                <label className="form-checkbox"><input type="checkbox" checked={createForm.ccpa_do_not_sell || false} onChange={e => setCreateForm(f => ({ ...f, ccpa_do_not_sell: e.target.checked }))} />CCPA Do Not Sell</label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingLead && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Lead</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input type="text" className="form-input" value={editForm.first_name || ''} onChange={e => setEditForm(f => ({ ...f, first_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input type="text" className="form-input" value={editForm.last_name || ''} onChange={e => setEditForm(f => ({ ...f, last_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Company</label>
                <input type="text" className="form-input" value={editForm.company_name || ''} onChange={e => setEditForm(f => ({ ...f, company_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input type="text" className="form-input" value={editForm.phone || ''} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Job Title</label>
                <input type="text" className="form-input" value={editForm.job_title || ''} onChange={e => setEditForm(f => ({ ...f, job_title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as LeadUpdate['status'] }))}>
                  {LEAD_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input type="text" className="form-input" value={editForm.assigned_to || ''} onChange={e => setEditForm(f => ({ ...f, assigned_to: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-checkbox"><input type="checkbox" checked={editForm.gdpr_consent || false} onChange={e => setEditForm(f => ({ ...f, gdpr_consent: e.target.checked }))} />GDPR Consent</label>
              </div>
              <div className="form-group">
                <label className="form-checkbox"><input type="checkbox" checked={editForm.ccpa_do_not_sell || false} onChange={e => setEditForm(f => ({ ...f, ccpa_do_not_sell: e.target.checked }))} />CCPA Do Not Sell</label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}