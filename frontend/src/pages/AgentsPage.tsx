import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_agents, create_agent, update_agent, delete_agent, start_agent, stop_agent } from '../api-client';
import { AgentResponse, AgentCreate, AgentUpdate, AgentListParams, AGENT_TYPE_OPTIONS, AGENT_STATUS_OPTIONS, AgentType, AgentStatus } from '../types';
export default function AgentsPage() {
  const navigate = useNavigate();
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<AgentListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editAgent, setEditAgent] = useState<AgentResponse | null>(null);
  const [form, setForm] = useState<AgentCreate>({ name: '', agent_type: 'orchestrator' });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  useEffect(() => { loadAgents(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadAgents = async () => {
    setLoading(true);
    try {
      const res = await list_agents(filters);
      setAgents(res.items);
      setTotal(res.total);
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setLoading(false); }
  };
  const handleCreate = async () => {
    try {
      await create_agent(form);
      setShowModal(false);
      setForm({ name: '', agent_type: 'orchestrator' });
      setToast({ message: 'Agent created successfully', type: 'success' });
      loadAgents();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const handleUpdate = async () => {
    if (!editAgent) return;
    try {
      const updateData: AgentUpdate = { name: form.name, description: form.description, configuration: form.configuration, capabilities: form.capabilities, max_concurrent_tasks: form.max_concurrent_tasks };
      await update_agent(editAgent.id, updateData);
      setEditAgent(null);
      setShowModal(false);
      setToast({ message: 'Agent updated successfully', type: 'success' });
      loadAgents();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this agent?')) return;
    try {
      await delete_agent(id);
      setToast({ message: 'Agent deleted successfully', type: 'success' });
      loadAgents();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const handleStart = async (id: string) => {
    setActionLoading(id);
    try {
      await start_agent(id);
      setToast({ message: 'Agent started', type: 'success' });
      loadAgents();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setActionLoading(null); }
  };
  const handleStop = async (id: string) => {
    setActionLoading(id);
    try {
      await stop_agent(id);
      setToast({ message: 'Agent stopped', type: 'success' });
      loadAgents();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setActionLoading(null); }
  };
  const openEdit = (agent: AgentResponse) => {
    setEditAgent(agent);
    setForm({ name: agent.name, agent_type: agent.agent_type, description: agent.description || '', configuration: agent.configuration, capabilities: agent.capabilities, max_concurrent_tasks: agent.max_concurrent_tasks });
    setShowModal(true);
  };
  const columns: Column<AgentResponse>[] = [
    { key: 'name', header: 'Name', render: (_, row) => <strong>{row.name}</strong> },
    { key: 'agent_type', header: 'Type', render: (v) => <span className="tag">{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`status-pill status-${v}`}>{String(v)}</span> },
    { key: 'capabilities', header: 'Capabilities', render: (v) => <div className="tags-container">{(v as string[]).slice(0, 3).map((c, i) => <span key={i} className="tag">{c}</span>)}{(v as string[]).length > 3 && <span className="tag">+{(v as string[]).length - 3}</span>}</div> },
    { key: 'current_task_count', header: 'Tasks' },
    { key: 'last_active_at', header: 'Last Active', render: (v) => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="table-actions">
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); navigate(`/agents/${row.id}`); }}>View</button>
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>Edit</button>
        {row.status === 'offline' || row.status === 'idle' ? (
          <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); handleStart(row.id); }} disabled={actionLoading === row.id}>{actionLoading === row.id ? '...' : '▶️'}</button>
        ) : (
          <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); handleStop(row.id); }} disabled={actionLoading === row.id}>{actionLoading === row.id ? '...' : '⏹️'}</button>
        )}
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Agents</h1><p className="page-subtitle">Manage your AI agents</p></div>
        <button className="btn btn-primary" onClick={() => { setEditAgent(null); setForm({ name: '', agent_type: 'orchestrator' }); setShowModal(true); }}>+ Add Agent</button>
      </div>
      <div className="card">
        <div className="filters-bar">
          <div className="filter-group">
            <label className="filter-label">Search</label>
            <input className="input" placeholder="Search agents..." value={filters.search || ''} onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })} />
          </div>
          <div className="filter-group">
            <label className="filter-label">Type</label>
            <select className="input" value={filters.agent_type || ''} onChange={(e) => setFilters({ ...filters, agent_type: e.target.value as AgentType || undefined, page: 1 })}>
              <option value="">All Types</option>
              {AGENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select className="input" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as AgentStatus || undefined, page: 1 })}>
              <option value="">All Status</option>
              {AGENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <DataTable data={agents} columns={columns} loading={loading} emptyMessage="No agents found" />
        {total > filters.page_size! && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '20px' }}>
            <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
            <span style={{ padding: '8px 16px', color: 'var(--text-secondary)' }}>Page {filters.page} of {Math.ceil(total / filters.page_size!)}</span>
            <button className="btn btn-secondary btn-sm" disabled={filters.page! >= Math.ceil(total / filters.page_size!)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editAgent ? 'Edit Agent' : 'Create Agent'}</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              {!editAgent && (
                <div className="form-group">
                  <label className="form-label required">Type</label>
                  <select className="form-input" value={form.agent_type} onChange={(e) => setForm({ ...form, agent_type: e.target.value as AgentType })}>
                    {AGENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Configuration (JSON)</label>
                <textarea className="form-input form-textarea" value={JSON.stringify(form.configuration || {}, null, 2)} onChange={(e) => { try { setForm({ ...form, configuration: JSON.parse(e.target.value) }); } catch {} }} />
              </div>
              <div className="form-group">
                <label className="form-label">Capabilities (comma-separated)</label>
                <input className="form-input" value={(form.capabilities || []).join(', ')} onChange={(e) => setForm({ ...form, capabilities: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Max Concurrent Tasks</label>
                <input className="form-input" type="number" min="1" max="100" value={form.max_concurrent_tasks || 5} onChange={(e) => setForm({ ...form, max_concurrent_tasks: Number(e.target.value) })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editAgent ? handleUpdate : handleCreate}>{editAgent ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}