import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_agents, create_agent, update_agent, delete_agent } from '../api-client';
import type { AgentResponse, AgentCreate, AgentUpdate, AgentListParams } from '../types';
import { AGENT_TYPE_OPTIONS, AGENT_STATUS_OPTIONS, AUTONOMY_LEVEL_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function AgentsPage() {
  const navigate = useNavigate();
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AgentListParams>({ page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editAgent, setEditAgent] = useState<AgentResponse | null>(null);
  const [form, setForm] = useState<AgentCreate>({ name: '', agent_type: 'analyst', autonomy_level: 'medium', max_concurrent_tasks: 5 });
  const [toast, setToast] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadAgents = async (params: AgentListParams) => {
    setLoading(true);
    try {
      const res = await list_agents(params);
      setAgents(res.items);
      setTotal(res.total);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadAgents(filters); }, [filters]);
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300));
  };
  const handleCreate = async () => {
    try {
      await create_agent(form);
      setToast('Agent created');
      setModalOpen(false);
      setForm({ name: '', agent_type: 'analyst', autonomy_level: 'medium', max_concurrent_tasks: 5 });
      loadAgents(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editAgent) return;
    try {
      const data: AgentUpdate = { name: form.name, description: form.description, status: editAgent.status as 'active' | 'inactive', autonomy_level: form.autonomy_level, max_concurrent_tasks: form.max_concurrent_tasks };
      await update_agent(editAgent.id, data);
      setToast('Agent updated');
      setEditAgent(null);
      setModalOpen(false);
      loadAgents(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this agent?')) return;
    try {
      await delete_agent(id);
      setToast('Agent deleted');
      loadAgents(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (agent: AgentResponse) => {
    setEditAgent(agent);
    setForm({ name: agent.name, description: agent.description || '', agent_type: agent.agent_type, autonomy_level: agent.autonomy_level, max_concurrent_tasks: agent.max_concurrent_tasks });
    setModalOpen(true);
  };
  const columns: Column<AgentResponse>[] = [
    { key: 'name', header: 'Name', render: (_, row) => <span style={{ fontWeight: 500 }}>{row.name}</span> },
    { key: 'agent_type', header: 'Type', render: v => <span className="tag">{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'autonomy_level', header: 'Autonomy', render: v => <span className="tag">{String(v)}</span> },
    { key: 'current_tasks', header: 'Tasks', render: (_, row) => `${row.current_tasks}/${row.max_concurrent_tasks}` },
    { key: 'total_tasks_completed', header: 'Completed' },
    { key: 'last_active_at', header: 'Last Active', render: v => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="action-btn" onClick={() => openEdit(row)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
        <button className="action-btn danger" onClick={() => handleDelete(row.id)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
      </div>
    )}
  ];
  return (
    <>
      <div className="page-header">
        <div><h1 className="page-title">Agents</h1><p className="page-subtitle">Manage AI agents and their configurations</p></div>
        <button className="btn btn-primary" onClick={() => { setEditAgent(null); setForm({ name: '', agent_type: 'analyst', autonomy_level: 'medium', max_concurrent_tasks: 5 }); setModalOpen(true); }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add Agent
        </button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Search agents..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="filter-input" value={filters.agent_type || ''} onChange={e => setFilters(f => ({ ...f, agent_type: e.target.value as AgentListParams['agent_type'], page: 1 }))}>
            <option value="">All Types</option>
            {AGENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-input" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as AgentListParams['status'], page: 1 }))}>
            <option value="">All Statuses</option>
            {AGENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable data={agents} columns={columns} loading={loading} onRowClick={row => navigate(`/agents/${row.id}`)} emptyMessage="No agents found" />
        {total > 0 && (
          <div className="pagination">
            <div className="pagination-info">Showing {agents.length} of {total} agents</div>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
              <button className="pagination-btn" disabled={agents.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editAgent ? 'Edit Agent' : 'Create Agent'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Agent name" />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Agent description" />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Type *</label>
                  <select className="form-select" value={form.agent_type} onChange={e => setForm(f => ({ ...f, agent_type: e.target.value as AgentCreate['agent_type'] }))}>
                    {AGENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Autonomy Level</label>
                  <select className="form-select" value={form.autonomy_level} onChange={e => setForm(f => ({ ...f, autonomy_level: e.target.value as AgentCreate['autonomy_level'] }))}>
                    {AUTONOMY_LEVEL_OPTIONS.map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Max Concurrent Tasks</label>
                <input className="form-input" type="number" min="1" max="100" value={form.max_concurrent_tasks} onChange={e => setForm(f => ({ ...f, max_concurrent_tasks: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editAgent ? handleUpdate : handleCreate}>{editAgent ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </>
  );
}