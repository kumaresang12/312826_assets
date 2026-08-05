import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_tickets, create_ticket, update_ticket, delete_ticket, assign_ticket, transition_ticket_status, list_agents, list_products } from '../api-client';
import { STATUS_OPTIONS, PRIORITY_LABEL_OPTIONS, CATEGORY_OPTIONS, SEVERITY_OPTIONS } from '../types';
import type { TicketResponse, TicketCreate, TicketUpdate, TicketListParams, AgentResponse, ProductResponse, Status, Category, Severity } from '../types';
const getPriorityBadgeClass = (label: string): string => {
  if (label === 'P1-A') return 'badge-red';
  if (label === 'P1-B') return 'badge-orange';
  if (label === 'P2-A') return 'badge-yellow';
  if (label === 'P2-B') return 'badge-amber';
  if (label === 'P3-A') return 'badge-blue';
  if (label === 'P3-B') return 'badge-sky';
  return 'badge-gray';
};
const getStatusBadgeClass = (status: string): string => {
  if (status === 'NEW') return 'badge-blue';
  if (status === 'PENDING_SUPERVISOR') return 'badge-purple';
  if (status === 'SUPERVISOR_APPROVED') return 'badge-green';
  if (status === 'SUPERVISOR_REJECTED') return 'badge-red';
  if (status === 'ESCALATED') return 'badge-orange';
  if (status === 'READY_FOR_AGENT') return 'badge-teal';
  if (status === 'IN_PROGRESS') return 'badge-indigo';
  if (status === 'RESOLVED') return 'badge-green';
  return 'badge-gray';
};
const getSeverityBadgeClass = (severity: string): string => {
  if (severity === 'Critical') return 'badge-red';
  if (severity === 'High') return 'badge-orange';
  if (severity === 'Medium') return 'badge-yellow';
  return 'badge-gray';
};
export default function TicketsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [tickets, setTickets] = useState<TicketResponse[]>([]);
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<TicketListParams>({
    status: (searchParams.get('status') as Status) || undefined,
    priority_label: undefined,
    category: undefined,
    severity: undefined,
    assigned_agent_id: undefined,
    search: ''
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingTicket, setEditingTicket] = useState<TicketResponse | null>(null);
  const [createForm, setCreateForm] = useState<TicketCreate>({
    title: '', description: '', category: 'Technical Issue', severity: 'Medium',
    product_id: '', reporter_name: '', reporter_email: '', reporter_phone: '',
    product_version: '', product_module: '', screenshot_urls: []
  });
  const [editForm, setEditForm] = useState<TicketUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const [transitioningId, setTransitioningId] = useState<string | null>(null);
  useEffect(() => {
    const loadData = async () => {
      try {
        const [agentsRes, productsRes] = await Promise.all([
          list_agents({ page_size: 100 }),
          list_products({ page_size: 100 })
        ]);
        setAgents(agentsRes.items);
        setProducts(productsRes.items);
        if (productsRes.items.length > 0) {
          setCreateForm(f => ({ ...f, product_id: productsRes.items[0].id }));
        }
      } catch (e) {
        console.error(e);
      }
    };
    loadData();
  }, []);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await list_tickets({ ...filters, page, page_size: 20 });
        setTickets(res.items);
        setTotalPages(res.total_pages);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filters, page]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      const newTicket = await create_ticket(createForm);
      setTickets(prev => [newTicket, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        title: '', description: '', category: 'Technical Issue', severity: 'Medium',
        product_id: products[0]?.id || '', reporter_name: '', reporter_email: '', reporter_phone: '',
        product_version: '', product_module: '', screenshot_urls: []
      });
      showToast('Ticket created successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!editingTicket) return;
    setSubmitting(true);
    try {
      const updated = await update_ticket(editingTicket.id, editForm);
      setTickets(prev => prev.map(t => t.id === updated.id ? updated : t));
      setShowEditModal(false);
      setEditingTicket(null);
      showToast('Ticket updated successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (ticket: TicketResponse) => {
    if (!window.confirm(`Delete ticket ${ticket.ticket_number}?`)) return;
    try {
      await delete_ticket(ticket.id);
      setTickets(prev => prev.filter(t => t.id !== ticket.id));
      showToast('Ticket deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleAssign = async (ticketId: string, agentId: string) => {
    setAssigningId(ticketId);
    try {
      const updated = await assign_ticket(ticketId, agentId);
      setTickets(prev => prev.map(t => t.id === updated.id ? updated : t));
      showToast('Ticket assigned', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setAssigningId(null);
    }
  };
  const handleTransition = async (ticketId: string, newStatus: string) => {
    setTransitioningId(ticketId);
    try {
      const updated = await transition_ticket_status(ticketId, newStatus);
      setTickets(prev => prev.map(t => t.id === updated.id ? updated : t));
      showToast('Status updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setTransitioningId(null);
    }
  };
  const openEditModal = (ticket: TicketResponse) => {
    setEditingTicket(ticket);
    setEditForm({
      title: ticket.title,
      description: ticket.description,
      category: ticket.category,
      severity: ticket.severity,
      product_id: ticket.product_id,
      product_version: ticket.product_version,
      product_module: ticket.product_module
    });
    setShowEditModal(true);
  };
  const columns: Column<TicketResponse>[] = [
    { key: 'ticket_number', header: 'Ticket #' },
    { key: 'title', header: 'Title', render: (_, row) => <span style={{ maxWidth: 200, display: 'inline-block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{row.title}</span> },
    { key: 'category', header: 'Category' },
    { key: 'severity', header: 'Severity', render: (_, row) => <span className={`badge ${getSeverityBadgeClass(row.severity)}`}>{row.severity}</span> },
    { key: 'priority_label', header: 'Priority', render: (_, row) => <span className={`badge ${getPriorityBadgeClass(row.priority_label)}`}>{row.priority_label}</span> },
    { key: 'status', header: 'Status', render: (_, row) => (
      <select value={row.status} onChange={e => handleTransition(row.id, e.target.value)} disabled={transitioningId === row.id} style={{ padding: '0.25rem', fontSize: '0.75rem' }}>
        {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
      </select>
    )},
    { key: 'assigned_agent_name', header: 'Assigned To', render: (_, row) => (
      <select value={row.assigned_agent_id || ''} onChange={e => handleAssign(row.id, e.target.value)} disabled={assigningId === row.id} style={{ padding: '0.25rem', fontSize: '0.75rem' }}>
        <option value="">Unassigned</option>
        {agents.filter(a => a.is_active).map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
      </select>
    )},
    { key: 'waiting_time_minutes', header: 'Waiting', render: (_, row) => (
      <span className={row.is_sla_breached ? 'sla-breach' : ''}>{row.waiting_time_minutes}m{row.is_sla_breached && <span className="sla-breach-icon">⚠️</span>}</span>
    )},
    { key: 'created_at', header: 'Created', render: (_, row) => new Date(row.created_at).toLocaleDateString() }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tickets</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Ticket</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label>Search</label>
          <input type="text" placeholder="Search tickets..." value={filters.search || ''} onChange={e => { setFilters(f => ({ ...f, search: e.target.value })); setPage(1); }} />
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select value={filters.status || ''} onChange={e => { setFilters(f => ({ ...f, status: e.target.value as Status || undefined })); setPage(1); }}>
            <option value="">All</option>
            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Priority</label>
          <select value={filters.priority_label || ''} onChange={e => { setFilters(f => ({ ...f, priority_label: e.target.value as typeof PRIORITY_LABEL_OPTIONS[number] || undefined })); setPage(1); }}>
            <option value="">All</option>
            {PRIORITY_LABEL_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Category</label>
          <select value={filters.category || ''} onChange={e => { setFilters(f => ({ ...f, category: e.target.value as Category || undefined })); setPage(1); }}>
            <option value="">All</option>
            {CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Severity</label>
          <select value={filters.severity || ''} onChange={e => { setFilters(f => ({ ...f, severity: e.target.value as Severity || undefined })); setPage(1); }}>
            <option value="">All</option>
            {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Agent</label>
          <select value={filters.assigned_agent_id || ''} onChange={e => { setFilters(f => ({ ...f, assigned_agent_id: e.target.value || undefined })); setPage(1); }}>
            <option value="">All</option>
            {agents.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading tickets...</div> : (
          <DataTable data={tickets} columns={columns} keyField="id" onRowClick={row => navigate(`/tickets/${row.id}`)}
            actions={row => (
              <>
                <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/tickets/${row.id}`)}>View</button>
                <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
              </>
            )}
          />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <span>Page {page} of {totalPages}</span>
            <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Ticket</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="form-group">
              <label>Title *</label>
              <input value={createForm.title} onChange={e => setCreateForm(f => ({ ...f, title: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Description *</label>
              <textarea value={createForm.description} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Category *</label>
              <select value={createForm.category} onChange={e => setCreateForm(f => ({ ...f, category: e.target.value as Category }))}>
                {CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Severity *</label>
              <select value={createForm.severity} onChange={e => setCreateForm(f => ({ ...f, severity: e.target.value as Severity }))}>
                {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Product *</label>
              <select value={createForm.product_id} onChange={e => setCreateForm(f => ({ ...f, product_id: e.target.value }))}>
                {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Product Version</label>
              <input value={createForm.product_version || ''} onChange={e => setCreateForm(f => ({ ...f, product_version: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Product Module</label>
              <input value={createForm.product_module || ''} onChange={e => setCreateForm(f => ({ ...f, product_module: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Reporter Name *</label>
              <input value={createForm.reporter_name} onChange={e => setCreateForm(f => ({ ...f, reporter_name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Reporter Email *</label>
              <input type="email" value={createForm.reporter_email} onChange={e => setCreateForm(f => ({ ...f, reporter_email: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Reporter Phone</label>
              <input value={createForm.reporter_phone || ''} onChange={e => setCreateForm(f => ({ ...f, reporter_phone: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingTicket && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Ticket</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="form-group">
              <label>Title</label>
              <input value={editForm.title || ''} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Category</label>
              <select value={editForm.category || ''} onChange={e => setEditForm(f => ({ ...f, category: e.target.value as Category }))}>
                {CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Severity</label>
              <select value={editForm.severity || ''} onChange={e => setEditForm(f => ({ ...f, severity: e.target.value as Severity }))}>
                {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}