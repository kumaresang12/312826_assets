import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_agents, create_agent, update_agent, delete_agent } from '../api-client';
import { ROLE_OPTIONS } from '../types';
import type { AgentResponse, AgentCreate, AgentUpdate, AgentListParams, Role } from '../types';
export default function AgentsPage() {
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<AgentListParams>({ search: '', role: undefined, is_active: undefined });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingAgent, setEditingAgent] = useState<AgentResponse | null>(null);
  const [createForm, setCreateForm] = useState<AgentCreate>({ name: '', email: '', phone: '', role: 'agent', is_active: true });
  const [editForm, setEditForm] = useState<AgentUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await list_agents({ ...filters, page, page_size: 20 });
        setAgents(res.items);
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
      const newAgent = await create_agent(createForm);
      setAgents(prev => [newAgent, ...prev]);
      setShowCreateModal(false);
      setCreateForm({ name: '', email: '', phone: '', role: 'agent', is_active: true });
      showToast('Agent created', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!editingAgent) return;
    setSubmitting(true);
    try {
      const updated = await update_agent(editingAgent.id, editForm);
      setAgents(prev => prev.map(a => a.id === updated.id ? updated : a));
      setShowEditModal(false);
      showToast('Agent updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (agent: AgentResponse) => {
    if (!window.confirm(`Delete agent ${agent.name}?`)) return;
    try {
      await delete_agent(agent.id);
      setAgents(prev => prev.filter(a => a.id !== agent.id));
      showToast('Agent deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleToggleActive = async (agent: AgentResponse) => {
    try {
      const updated = await update_agent(agent.id, { is_active: !agent.is_active });
      setAgents(prev => prev.map(a => a.id === updated.id ? updated : a));
      showToast(`Agent ${updated.is_active ? 'activated' : 'deactivated'}`, 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEditModal = (agent: AgentResponse) => {
    setEditingAgent(agent);
    setEditForm({ name: agent.name, email: agent.email, phone: agent.phone, role: agent.role, is_active: agent.is_active });
    setShowEditModal(true);
  };
  const columns: Column<AgentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (_, row) => <span className={`badge ${row.role === 'supervisor' ? 'badge-purple' : 'badge-blue'}`}>{row.role}</span> },
    { key: 'assigned_ticket_count', header: 'Tickets' },
    { key: 'is_active', header: 'Active', render: (_, row) => <button className={`toggle ${row.is_active ? 'active' : ''}`} onClick={() => handleToggleActive(row)} /> },
    { key: 'created_at', header: 'Created', render: (_, row) => new Date(row.created_at).toLocaleDateString() }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Agents</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Agent</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label>Search</label>
          <input type="text" placeholder="Search agents..." value={filters.search || ''} onChange={e => { setFilters(f => ({ ...f, search: e.target.value })); setPage(1); }} />
        </div>
        <div className="filter-group">
          <label>Role</label>
          <select value={filters.role || ''} onChange={e => { setFilters(f => ({ ...f, role: e.target.value as Role || undefined })); setPage(1); }}>
            <option value="">All</option>
            {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => { setFilters(f => ({ ...f, is_active: e.target.value === '' ? undefined : e.target.value === 'true' })); setPage(1); }}>
            <option value="">All</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading agents...</div> : (
          <DataTable data={agents} columns={columns} keyField="id"
            actions={row => (
              <>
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
              <h2 className="modal-title">Add Agent</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="form-group">
              <label>Name *</label>
              <input value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Email *</label>
              <input type="email" value={createForm.email} onChange={e => setCreateForm(f => ({ ...f, email: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Phone</label>
              <input value={createForm.phone || ''} onChange={e => setCreateForm(f => ({ ...f, phone: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Role *</label>
              <select value={createForm.role} onChange={e => setCreateForm(f => ({ ...f, role: e.target.value as Role }))}>
                {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label><input type="checkbox" checked={createForm.is_active ?? true} onChange={e => setCreateForm(f => ({ ...f, is_active: e.target.checked }))} style={{ marginRight: '0.5rem' }} />Active</label>
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingAgent && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Agent</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="form-group">
              <label>Name</label>
              <input value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input type="email" value={editForm.email || ''} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Phone</label>
              <input value={editForm.phone || ''} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Role</label>
              <select value={editForm.role || ''} onChange={e => setEditForm(f => ({ ...f, role: e.target.value as Role }))}>
                {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label><input type="checkbox" checked={editForm.is_active ?? true} onChange={e => setEditForm(f => ({ ...f, is_active: e.target.checked }))} style={{ marginRight: '0.5rem' }} />Active</label>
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