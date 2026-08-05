import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_tickets, create_ticket, update_ticket, delete_ticket } from '../api-client';
import type { TicketResponse, TicketCreate, TicketUpdate, TicketListParams, Status, Priority, Category, Channel } from '../types';
import { STATUS_OPTIONS, PRIORITY_OPTIONS, CATEGORY_OPTIONS, CHANNEL_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TicketsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [tickets, setTickets] = useState<TicketResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<TicketListParams>({
    search: '',
    status: (searchParams.get('status') as Status) || undefined,
    priority: undefined,
    category: undefined,
    page: 1,
    page_size: 20,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<TicketResponse | null>(null);
  const [createForm, setCreateForm] = useState<TicketCreate>({ subject: '', description: '', customer_name: '', customer_email: '', channel: 'email' });
  const [editForm, setEditForm] = useState<TicketUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadTickets = async (params: TicketListParams) => {
    setLoading(true);
    try {
      const data = await list_tickets(params);
      setTickets(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadTickets(filters);
  }, [filters]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(timeout);
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_ticket(createForm);
      setShowCreateModal(false);
      setCreateForm({ subject: '', description: '', customer_name: '', customer_email: '', channel: 'email' });
      setToast('Ticket created successfully');
      loadTickets(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!selectedTicket) return;
    setSubmitting(true);
    try {
      await update_ticket(selectedTicket.id, editForm);
      setShowEditModal(false);
      setSelectedTicket(null);
      setToast('Ticket updated successfully');
      loadTickets(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (ticket: TicketResponse) => {
    if (!window.confirm(`Delete ticket ${ticket.ticket_number}?`)) return;
    try {
      await delete_ticket(ticket.id);
      setToast('Ticket deleted');
      loadTickets(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEditModal = (ticket: TicketResponse) => {
    setSelectedTicket(ticket);
    setEditForm({
      subject: ticket.subject,
      description: ticket.description,
      status: ticket.status,
      category: ticket.category || undefined,
      priority: ticket.priority,
      tags: ticket.tags,
    });
    setShowEditModal(true);
  };
  const columns: Column<TicketResponse>[] = [
    { key: 'ticket_number', header: 'Ticket #' },
    { key: 'subject', header: 'Subject' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill pill-${v}`}>{String(v).toUpperCase()}</span> },
    { key: 'category', header: 'Category', render: (v) => v ? String(v).replace('_', ' ') : '-' },
    { key: 'assigned_agent_name', header: 'Assigned To', render: (v) => v || 'Unassigned' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div style={{ display: 'flex', gap: '4px' }} onClick={e => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
        <button className="icon-btn" onClick={() => handleDelete(row)} title="Delete">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      </div>
    )},
  ];
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tickets</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Ticket</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Search</label>
          <input type="text" className="input" placeholder="Search tickets..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as Status || undefined, page: 1 }))}>
            <option value="">All</option>
            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Priority</label>
          <select className="select" value={filters.priority || ''} onChange={e => setFilters(f => ({ ...f, priority: e.target.value as Priority || undefined, page: 1 }))}>
            <option value="">All</option>
            {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p.toUpperCase()}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Category</label>
          <select className="select" value={filters.category || ''} onChange={e => setFilters(f => ({ ...f, category: e.target.value as Category || undefined, page: 1 }))}>
            <option value="">All</option>
            {CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable data={tickets} columns={columns} loading={loading} onRowClick={(row) => navigate(`/tickets/${row.id}`)} emptyMessage="No tickets found. Create your first ticket!" />
      </div>
      {totalPages > 1 && (
        <div className="pagination">
          <button disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
          <span>Page {filters.page} of {totalPages} ({total} total)</span>
          <button disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
        </div>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Ticket</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Subject *</label>
                <input type="text" className="input" value={createForm.subject} onChange={e => setCreateForm(f => ({ ...f, subject: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Description *</label>
                <textarea className="textarea" value={createForm.description} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Customer Name *</label>
                  <input type="text" className="input" value={createForm.customer_name} onChange={e => setCreateForm(f => ({ ...f, customer_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>Customer Email *</label>
                  <input type="email" className="input" value={createForm.customer_email} onChange={e => setCreateForm(f => ({ ...f, customer_email: e.target.value }))} />
                </div>
              </div>
              <div className="form-group">
                <label>Customer Phone</label>
                <input type="text" className="input" value={createForm.customer_phone || ''} onChange={e => setCreateForm(f => ({ ...f, customer_phone: e.target.value || null }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Channel *</label>
                  <select className="select" value={createForm.channel} onChange={e => setCreateForm(f => ({ ...f, channel: e.target.value as Channel }))}>
                    {CHANNEL_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Category</label>
                  <select className="select" value={createForm.category || ''} onChange={e => setCreateForm(f => ({ ...f, category: e.target.value as Category || null }))}>
                    <option value="">Select...</option>
                    {CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Priority</label>
                <select className="select" value={createForm.priority || ''} onChange={e => setCreateForm(f => ({ ...f, priority: e.target.value as Priority || null }))}>
                  <option value="">Select...</option>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p.toUpperCase()}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && selectedTicket && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Ticket</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Subject *</label>
                <input type="text" className="input" value={editForm.subject || ''} onChange={e => setEditForm(f => ({ ...f, subject: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Description *</label>
                <textarea className="textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Status *</label>
                  <select className="select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as Status }))}>
                    {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Priority *</label>
                  <select className="select" value={editForm.priority || ''} onChange={e => setEditForm(f => ({ ...f, priority: e.target.value as Priority }))}>
                    {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p.toUpperCase()}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Category</label>
                <select className="select" value={editForm.category || ''} onChange={e => setEditForm(f => ({ ...f, category: e.target.value as Category || undefined }))}>
                  <option value="">Select...</option>
                  {CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Tags (comma-separated)</label>
                <input type="text" className="input" value={(editForm.tags || []).join(', ')} onChange={e => setEditForm(f => ({ ...f, tags: e.target.value.split(',').map(t => t.trim()).filter(Boolean) }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}