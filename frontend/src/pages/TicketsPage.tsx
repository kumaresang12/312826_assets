import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_tickets, create_ticket, list_customers, list_categories, list_agents } from '../api-client';
import type { TicketResponse, TicketCreate, TicketListParams, CustomerResponse, CategoryResponse, AgentResponse } from '../types';
import { TICKET_STATUS_OPTIONS, PRIORITY_OPTIONS, SOURCE_CHANNEL_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TicketsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [tickets, setTickets] = useState<TicketResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<TicketListParams>({
    status: (searchParams.get('status') as TicketListParams['status']) || undefined,
    priority: (searchParams.get('priority') as TicketListParams['priority']) || undefined,
    search: '',
    assigned_agent_id: '',
  });
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<TicketCreate>({ subject: '', description: '', customer_id: '', category_id: '', priority: 'p3', source_channel: 'web' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [l1Categories, setL1Categories] = useState<CategoryResponse[]>([]);
  const [l2Categories, setL2Categories] = useState<CategoryResponse[]>([]);
  const [l3Categories, setL3Categories] = useState<CategoryResponse[]>([]);
  const [selectedL1, setSelectedL1] = useState('');
  const [selectedL2, setSelectedL2] = useState('');
  useEffect(() => {
    const load = async () => {
      try {
        const [custData, catData, agentData] = await Promise.all([
          list_customers({ page_size: 100 }),
          list_categories({}),
          list_agents({ page_size: 100 }),
        ]);
        setCustomers(custData.items);
        setCategories(catData.items);
        setAgents(agentData.items);
        setL1Categories(catData.items.filter(c => c.level === 1));
      } catch (e) {
        console.error(e);
      }
    };
    load();
  }, []);
  useEffect(() => {
    if (selectedL1) {
      setL2Categories(categories.filter(c => c.level === 2 && c.parent_id === selectedL1));
      setSelectedL2('');
      setL3Categories([]);
      setForm(f => ({ ...f, category_id: '' }));
    }
  }, [selectedL1, categories]);
  useEffect(() => {
    if (selectedL2) {
      setL3Categories(categories.filter(c => c.level === 3 && c.parent_id === selectedL2));
      setForm(f => ({ ...f, category_id: '' }));
    }
  }, [selectedL2, categories]);
  useEffect(() => {
    if (selectedL2 && l3Categories.length === 0 && !form.category_id) {
      setForm(f => ({ ...f, category_id: selectedL2 }));
    }
  }, [selectedL2, l3Categories, form.category_id]);
  useEffect(() => {
    if (selectedL1 && l2Categories.length === 0 && !form.category_id) {
      setForm(f => ({ ...f, category_id: selectedL1 }));
    }
  }, [selectedL1, l2Categories, form.category_id]);
  const loadTickets = async (params: TicketListParams, p: number) => {
    setLoading(true);
    setError(null);
    try {
      const cleanParams: TicketListParams = { ...params, page: p, page_size: 20 };
      Object.keys(cleanParams).forEach(k => {
        const key = k as keyof TicketListParams;
        if (cleanParams[key] === '' || cleanParams[key] === undefined) delete cleanParams[key];
      });
      const data = await list_tickets(cleanParams);
      setTickets(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadTickets(filters, page);
  }, [filters, page]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: value }));
      setPage(1);
    }, 300);
    setDebounce(timer);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_ticket(form);
      setShowModal(false);
      setForm({ subject: '', description: '', customer_id: '', category_id: '', priority: 'p3', source_channel: 'web' });
      setSelectedL1('');
      setSelectedL2('');
      setToast('Ticket created successfully');
      loadTickets(filters, 1);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const columns: Column<TicketResponse>[] = [
    { key: 'ticket_number', header: 'Ticket #' },
    { key: 'subject', header: 'Subject', render: (v) => <span style={{ fontWeight: 500 }}>{String(v)}</span> },
    { key: 'customer_name', header: 'Customer' },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill pill-${v}`}>{String(v).toUpperCase()}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace(/_/g, ' ')}</span> },
    { key: 'sla_status', header: 'SLA', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace(/_/g, ' ')}</span> },
    { key: 'assigned_agent_name', header: 'Agent', render: (v) => v ? String(v) : <span style={{ color: 'var(--text-muted)' }}>Unassigned</span> },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tickets ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Ticket</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search tickets..." onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={(e) => { setFilters(f => ({ ...f, status: e.target.value as TicketListParams['status'] || undefined })); setPage(1); }}>
          <option value="">All Statuses</option>
          {TICKET_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={(e) => { setFilters(f => ({ ...f, priority: e.target.value as TicketListParams['priority'] || undefined })); setPage(1); }}>
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p.toUpperCase()}</option>)}
        </select>
        <select className="filter-select" value={filters.assigned_agent_id || ''} onChange={(e) => { setFilters(f => ({ ...f, assigned_agent_id: e.target.value || undefined })); setPage(1); }}>
          <option value="">All Agents</option>
          {agents.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading tickets...</div> : (
        <div className="card">
          <DataTable
            data={tickets}
            columns={columns}
            actions={(row) => (
              <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/tickets/${row.id}`)}>View</button>
            )}
          />
          {totalPages > 1 && (
            <div className="pagination">
              <button disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
              <span>Page {page} of {totalPages}</span>
              <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          )}
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Ticket</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Subject</label>
                <input type="text" className="form-input" value={form.subject} onChange={(e) => setForm(f => ({ ...f, subject: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Description</label>
                <textarea className="form-textarea" value={form.description} onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Customer</label>
                <select className="form-select" value={form.customer_id} onChange={(e) => setForm(f => ({ ...f, customer_id: e.target.value }))}>
                  <option value="">Select customer...</option>
                  {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Category (L1)</label>
                <select className="form-select" value={selectedL1} onChange={(e) => setSelectedL1(e.target.value)}>
                  <option value="">Select category...</option>
                  {l1Categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              {selectedL1 && l2Categories.length > 0 && (
                <div className="form-group">
                  <label className="form-label">Category (L2)</label>
                  <select className="form-select" value={selectedL2} onChange={(e) => setSelectedL2(e.target.value)}>
                    <option value="">Select subcategory...</option>
                    {l2Categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              )}
              {selectedL2 && l3Categories.length > 0 && (
                <div className="form-group">
                  <label className="form-label required">Category (L3)</label>
                  <select className="form-select" value={form.category_id} onChange={(e) => setForm(f => ({ ...f, category_id: e.target.value }))}>
                    <option value="">Select specific category...</option>
                    {l3Categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={form.priority} onChange={(e) => setForm(f => ({ ...f, priority: e.target.value as TicketCreate['priority'] }))}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p.toUpperCase()}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Source Channel</label>
                <select className="form-select" value={form.source_channel} onChange={(e) => setForm(f => ({ ...f, source_channel: e.target.value as TicketCreate['source_channel'] }))}>
                  {SOURCE_CHANNEL_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !form.subject || !form.description || !form.customer_id || (!form.category_id && !selectedL1)}>
                {saving ? 'Creating...' : 'Create Ticket'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}