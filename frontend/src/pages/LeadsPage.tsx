import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_leads, create_lead, update_lead, delete_lead, list_sales_reps } from '../api-client';
import type { Lead, LeadCreate, LeadUpdate, LeadListParams, SalesRep } from '../types';
import { LEAD_PRIORITY_OPTIONS, ASSIGNMENT_TIER_OPTIONS } from '../types';
export default function LeadsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [salesReps, setSalesReps] = useState<SalesRep[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<LeadListParams>({
    search: '',
    priority: searchParams.get('priority') as LeadListParams['priority'] || undefined,
    assignment_tier: undefined,
    assigned_rep_id: undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [form, setForm] = useState<LeadCreate>({
    first_name: '', last_name: '', email: '', phone: '', company: '',
    job_title: '', territory: '', lead_score: 50, expected_revenue: null,
    source: '', notes: ''
  });
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: LeadListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_leads(params);
      setLeads(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadSalesReps = async () => {
    try {
      const res = await list_sales_reps({ is_active: true, page_size: 100 });
      setSalesReps(res.items);
    } catch (e) { /* ignore */ }
  };
  useEffect(() => { loadSalesReps(); }, []);
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };
  const handleCreate = () => {
    setEditingLead(null);
    setForm({
      first_name: '', last_name: '', email: '', phone: '', company: '',
      job_title: '', territory: '', lead_score: 50, expected_revenue: null,
      source: '', notes: ''
    });
    setShowModal(true);
  };
  const handleEdit = (lead: Lead) => {
    setEditingLead(lead);
    setForm({
      first_name: lead.first_name, last_name: lead.last_name, email: lead.email,
      phone: lead.phone || '', company: lead.company, job_title: lead.job_title || '',
      territory: lead.territory, lead_score: lead.lead_score,
      expected_revenue: lead.expected_revenue, source: lead.source || '', notes: lead.notes || ''
    });
    setShowModal(true);
  };
  const handleDelete = async (lead: Lead) => {
    if (!window.confirm(`Delete lead "${lead.first_name} ${lead.last_name}"?`)) return;
    try {
      await delete_lead(lead.id);
      setLeads(l => l.filter(x => x.id !== lead.id));
      setToast('Lead deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingLead) {
        const updated = await update_lead(editingLead.id, form as LeadUpdate);
        setLeads(l => l.map(x => x.id === updated.id ? updated : x));
        setToast('Lead updated');
      } else {
        const created = await create_lead(form);
        setLeads(l => [created, ...l]);
        setToast('Lead created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const formatCurrency = (val: number | null) => {
    if (val === null || val === undefined) return '-';
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val);
  };
  const getPriorityClass = (priority: string) => {
    const map: Record<string, string> = { 'Hot': 'pill-hot', 'Warm': 'pill-warm', 'Cold': 'pill-cold', 'Unqualified': 'pill-unqualified' };
    return map[priority] || 'pill-unqualified';
  };
  const getTierClass = (tier: string) => {
    const map: Record<string, string> = { 'Senior': 'pill-senior', 'Standard': 'pill-standard', 'Queue': 'pill-queue', 'Unassigned': 'pill-unassigned' };
    return map[tier] || 'pill-unassigned';
  };
  const columns: Column<Lead>[] = [
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'email', header: 'Email' },
    { key: 'company', header: 'Company' },
    { key: 'territory', header: 'Territory' },
    { key: 'lead_score', header: 'Score' },
    { key: 'expected_revenue', header: 'Revenue', render: (v) => formatCurrency(v as number | null) },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill ${getPriorityClass(v as string)}`}>{v as string}</span> },
    { key: 'assignment_tier', header: 'Tier', render: (v) => <span className={`pill ${getTierClass(v as string)}`}>{v as string}</span> },
    { key: 'assigned_rep_name', header: 'Assigned Rep', render: (v) => (v as string) || '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={(e) => { e.stopPropagation(); handleEdit(row); }} title="Edit">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
        <button className="icon-btn danger" onClick={(e) => { e.stopPropagation(); handleDelete(row); }} title="Delete">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Leads</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ New Lead</button>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search leads..." defaultValue={filters.search} onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.priority || ''} onChange={(e) => setFilters(f => ({ ...f, priority: e.target.value as LeadListParams['priority'] || undefined, page: 1 }))}>
          <option value="">All Priorities</option>
          {LEAD_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="filter-select" value={filters.assignment_tier || ''} onChange={(e) => setFilters(f => ({ ...f, assignment_tier: e.target.value as LeadListParams['assignment_tier'] || undefined, page: 1 }))}>
          <option value="">All Tiers</option>
          {ASSIGNMENT_TIER_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="filter-select" value={filters.assigned_rep_id || ''} onChange={(e) => setFilters(f => ({ ...f, assigned_rep_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Reps</option>
          {salesReps.map(r => <option key={r.id} value={r.id}>{r.first_name} {r.last_name}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable data={leads} columns={columns} onRowClick={(row) => navigate(`/leads/${row.id}`)} loading={loading} emptyMessage="No leads found. Create your first lead!" />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
            <span className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</span>
            <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingLead ? 'Edit Lead' : 'New Lead'}</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label className="form-label required">First Name</label>
                    <input type="text" className="form-input" required value={form.first_name} onChange={(e) => setForm(f => ({ ...f, first_name: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Last Name</label>
                    <input type="text" className="form-input" required value={form.last_name} onChange={(e) => setForm(f => ({ ...f, last_name: e.target.value }))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label required">Email</label>
                  <input type="email" className="form-input" required value={form.email} disabled={!!editingLead} onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input type="tel" className="form-input" value={form.phone || ''} onChange={(e) => setForm(f => ({ ...f, phone: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Company</label>
                  <input type="text" className="form-input" required value={form.company} onChange={(e) => setForm(f => ({ ...f, company: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Job Title</label>
                  <input type="text" className="form-input" value={form.job_title || ''} onChange={(e) => setForm(f => ({ ...f, job_title: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Territory</label>
                  <input type="text" className="form-input" required value={form.territory} onChange={(e) => setForm(f => ({ ...f, territory: e.target.value }))} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label className="form-label required">Lead Score (0-100)</label>
                    <input type="number" className="form-input" required min={0} max={100} value={form.lead_score} onChange={(e) => setForm(f => ({ ...f, lead_score: Number(e.target.value) }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Expected Revenue</label>
                    <input type="number" className="form-input" min={0} value={form.expected_revenue ?? ''} onChange={(e) => setForm(f => ({ ...f, expected_revenue: e.target.value ? Number(e.target.value) : null }))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Source</label>
                  <input type="text" className="form-input" value={form.source || ''} onChange={(e) => setForm(f => ({ ...f, source: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm(f => ({ ...f, notes: e.target.value || null }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}