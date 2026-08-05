import { useState, useEffect } from 'react';
import { list_agents, create_agent, update_agent, delete_agent } from '../api-client';
import type { AgentResponse, AgentCreate, AgentUpdate, AgentListParams, Tier, Team } from '../types';
import { TIER_OPTIONS, TEAM_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function AgentsPage() {
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<AgentListParams>({ search: '', tier: undefined, team: undefined, is_available: undefined, page: 1, page_size: 20 });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState<AgentResponse | null>(null);
  const [createForm, setCreateForm] = useState<AgentCreate>({ name: '', email: '', tier: 'l1', team: 'general_support', max_tickets: 10, skills: [] });
  const [editForm, setEditForm] = useState<AgentUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadAgents = async (params: AgentListParams) => {
    setLoading(true);
    try {
      const data = await list_agents(params);
      setAgents(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadAgents(filters);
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
      await create_agent(createForm);
      setShowCreateModal(false);
      setCreateForm({ name: '', email: '', tier: 'l1', team: 'general_support', max_tickets: 10, skills: [] });
      setToast('Agent created successfully');
      loadAgents(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!selectedAgent) return;
    setSubmitting(true);
    try {
      await update_agent(selectedAgent.id, editForm);
      setShowEditModal(false);
      setSelectedAgent(null);
      setToast('Agent updated successfully');
      loadAgents(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (agent: AgentResponse) => {
    if (!window.confirm(`Delete agent ${agent.name}?`)) return;
    try {
      await delete_agent(agent.id);
      setToast('Agent deleted');
      loadAgents(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleToggleAvailability = async (agent: AgentResponse) => {
    try {
      await update_agent(agent.id, { is_available: !agent.is_available });
      setToast(`Agent ${agent.is_available ? 'marked unavailable' : 'marked available'}`);
      loadAgents(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEditModal = (agent: AgentResponse) => {
    setSelectedAgent(agent);
    setEditForm({
      name: agent.name,
      tier: agent.tier,
      team: agent.team,
      max_tickets: agent.max_tickets,
      skills: agent.skills,
      is_available: agent.is_available,
    });
    setShowEditModal(true);
  };
  const columns: Column<AgentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'tier', header: 'Tier', render: (v) => <span className={`pill pill-${v}`}>{String(v).toUpperCase()}</span> },
    { key: 'team', header: 'Team', render: (v) => String(v).replace('_', ' ') },
    { key: 'current_tickets', header: 'Current' },
    { key: 'max_tickets', header: 'Max' },
    { key: 'is_available', header: 'Available', render: (v, row) => (
      <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }} onClick={e => e.stopPropagation()}>
        <span className={`availability-dot ${v ? 'available' : 'unavailable'}`}></span>
        <button className="btn btn-sm btn-secondary" onClick={() => handleToggleAvailability(row)}>{v ? 'Set Unavailable' : 'Set Available'}</button>
      </span>
    )},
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
        <h1 className="page-title">Agents</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Agent</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Search</label>
          <input type="text" className="input" placeholder="Search agents..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label>Tier</label>
          <select className="select" value={filters.tier || ''} onChange={e => setFilters(f => ({ ...f, tier: e.target.value as Tier || undefined, page: 1 }))}>
            <option value="">All</option>
            {TIER_OPTIONS.map(t => <option key={t} value={t}>{t.toUpperCase()}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Team</label>
          <select className="select" value={filters.team || ''} onChange={e => setFilters(f => ({ ...f, team: e.target.value as Team || undefined, page: 1 }))}>
            <option value="">All</option>
            {TEAM_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Availability</label>
          <select className="select" value={filters.is_available === undefined ? '' : String(filters.is_available)} onChange={e => setFilters(f => ({ ...f, is_available: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 }))}>
            <option value="">All</option>
            <option value="true">Available</option>
            <option value="false">Unavailable</option>
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable data={agents} columns={columns} loading={loading} emptyMessage="No agents found. Add your first agent!" />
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
              <h2 className="modal-title">Create Agent</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label>Name *</label>
                  <input type="text" className="input" value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>Email *</label>
                  <input type="email" className="input" value={createForm.email} onChange={e => setCreateForm(f => ({ ...f, email: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Tier *</label>
                  <select className="select" value={createForm.tier} onChange={e => setCreateForm(f => ({ ...f, tier: e.target.value as Tier }))}>
                    {TIER_OPTIONS.map(t => <option key={t} value={t}>{t.toUpperCase()}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Team *</label>
                  <select className="select" value={createForm.team} onChange={e => setCreateForm(f => ({ ...f, team: e.target.value as Team }))}>
                    {TEAM_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Max Tickets</label>
                <input type="number" className="input" min="1" max="50" value={createForm.max_tickets} onChange={e => setCreateForm(f => ({ ...f, max_tickets: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label>Skills (comma-separated)</label>
                <input type="text" className="input" value={(createForm.skills || []).join(', ')} onChange={e => setCreateForm(f => ({ ...f, skills: e.target.value.split(',').map(s => s.trim()).filter(Boolean) }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && selectedAgent && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Agent</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Name *</label>
                <input type="text" className="input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Tier *</label>
                  <select className="select" value={editForm.tier || ''} onChange={e => setEditForm(f => ({ ...f, tier: e.target.value as Tier }))}>
                    {TIER_OPTIONS.map(t => <option key={t} value={t}>{t.toUpperCase()}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Team *</label>
                  <select className="select" value={editForm.team || ''} onChange={e => setEditForm(f => ({ ...f, team: e.target.value as Team }))}>
                    {TEAM_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Max Tickets</label>
                <input type="number" className="input" min="1" max="50" value={editForm.max_tickets || ''} onChange={e => setEditForm(f => ({ ...f, max_tickets: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label>Skills (comma-separated)</label>
                <input type="text" className="input" value={(editForm.skills || []).join(', ')} onChange={e => setEditForm(f => ({ ...f, skills: e.target.value.split(',').map(s => s.trim()).filter(Boolean) }))} />
              </div>
              <div className="form-group">
                <label className="checkbox-group">
                  <input type="checkbox" checked={editForm.is_available || false} onChange={e => setEditForm(f => ({ ...f, is_available: e.target.checked }))} />
                  Available for ticket assignment
                </label>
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