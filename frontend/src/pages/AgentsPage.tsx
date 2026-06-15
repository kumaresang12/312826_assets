import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_agents, create_agent, update_agent, delete_agent } from '../api-client';
import type { AgentResponse, AgentCreateRequest, AgentUpdateRequest, AgentListParams } from '../types';
import { AGENT_TYPE_OPTIONS, AGENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function AgentsPage() {
  const navigate = useNavigate();
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<AgentListParams>({ page: 1, page_size: 20 });
  const [searchName, setSearchName] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [selected, setSelected] = useState<AgentResponse | null>(null);
  const [form, setForm] = useState<AgentCreateRequest>({ name: '', agent_type: 'extractor', status: 'active' });
  const [editForm, setEditForm] = useState<AgentUpdateRequest>({});
  const [capabilitiesStr, setCapabilitiesStr] = useState('');
  const [editCapStr, setEditCapStr] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_agents(filters);
      setAgents(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  const showToast = (type: string, message: string) => { setToast({ type, message }); setTimeout(() => setToast(null), 4000); };
  const handleCreate = async () => {
    if (!form.name) return;
    setSubmitting(true);
    try {
      const caps = capabilitiesStr.split(',').map(s => s.trim()).filter(Boolean);
      await create_agent({ ...form, capabilities: caps });
      showToast('success', 'Agent created');
      setShowCreate(false);
      setForm({ name: '', agent_type: 'extractor', status: 'active' });
      setCapabilitiesStr('');
      loadData();
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleEdit = async () => {
    if (!selected) return;
    setSubmitting(true);
    try {
      const caps = editCapStr.split(',').map(s => s.trim()).filter(Boolean);
      await update_agent(selected.id, { ...editForm, capabilities: caps });
      showToast('success', 'Agent updated');
      setShowEdit(false);
      loadData();
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (agent: AgentResponse) => {
    if (!window.confirm(`Delete "${agent.name}"?`)) return;
    try {
      await delete_agent(agent.id);
      showToast('success', 'Agent deleted');
      loadData();
    } catch (e) { showToast('error', (e as Error).message); }
  };
  const openEdit = (agent: AgentResponse) => {
    setSelected(agent);
    setEditForm({ name: agent.name, description: agent.description, version: agent.version, configuration: agent.configuration, status: agent.status });
    setEditCapStr(agent.capabilities.join(', '));
    setShowEdit(true);
  };
  const columns: Column<AgentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'agent_type', header: 'Type', render: v => <span className="pill pill-info">{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${v === 'active' ? 'pill-success' : v === 'inactive' ? 'pill-warning' : 'pill-error'}`}>{String(v)}</span> },
    { key: 'version', header: 'Version' },
    { key: 'capabilities', header: 'Capabilities', render: v => Array.isArray(v) ? v.join(', ') : '' },
    { key: 'created_at', header: 'Created', render: v => v ? new Date(String(v)).toLocaleDateString() : '' },
    { key: 'id', header: 'Actions', render: (_v, row) => (
      <>
        <button className="btn btn-sm" onClick={e => { e.stopPropagation(); openEdit(row); }}>Edit</button>
        <button className="btn btn-sm btn-danger" onClick={e => { e.stopPropagation(); handleDelete(row); }}>Delete</button>
      </>
    )},
  ];
  const filteredAgents = searchName ? agents.filter(a => a.name.toLowerCase().includes(searchName.toLowerCase())) : agents;
  return (
    <div className="page">
      <div className="page-header">
        <h1>Agents</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ New Agent</button>
      </div>
      <div className="filters-bar">
        <input type="text" placeholder="Search by name..." value={searchName} onChange={e => setSearchName(e.target.value)} />
        <select value={filters.agent_type || ''} onChange={e => setFilters({ ...filters, agent_type: e.target.value as AgentCreateRequest['agent_type'] || undefined, page: 1 })}>
          <option value="">All Types</option>
          {AGENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as AgentResponse['status'] || undefined, page: 1 })}>
          <option value="">All Statuses</option>
          {AGENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {loading ? <div className="loading">Loading...</div> : filteredAgents.length === 0 ? <div className="empty-state">No agents found.</div> : (
        <>
          <DataTable<AgentResponse> data={filteredAgents} columns={columns} onRowClick={a => navigate(`/agents/${a.id}`)} />
          <div className="pagination">
            <button disabled={page <= 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Prev</button>
            <span>Page {page} of {totalPages} ({total} total)</span>
            <button disabled={page >= totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
          </div>
        </>
      )}
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Create Agent</h2>
            <label>Name *<input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
            <label>Description<textarea value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></label>
            <label>Type *<select value={form.agent_type} onChange={e => setForm({ ...form, agent_type: e.target.value as AgentCreateRequest['agent_type'] })}>
              {AGENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
            </select></label>
            <label>Status *<select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as AgentCreateRequest['status'] })}>
              {AGENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select></label>
            <label>Version<input value={form.version || ''} onChange={e => setForm({ ...form, version: e.target.value })} /></label>
            <label>Capabilities (comma-separated)<input value={capabilitiesStr} onChange={e => setCapabilitiesStr(e.target.value)} /></label>
            <label>Configuration (JSON)<textarea value={form.configuration ? JSON.stringify(form.configuration) : ''} onChange={e => { try { setForm({ ...form, configuration: JSON.parse(e.target.value) }); } catch {} }} /></label>
            <div className="modal-actions">
              <button className="btn" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEdit && selected && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Edit Agent</h2>
            <label>Name<input value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} /></label>
            <label>Description<textarea value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} /></label>
            <label>Status<select value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as AgentUpdateRequest['status'] })}>
              {AGENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select></label>
            <label>Version<input value={editForm.version || ''} onChange={e => setEditForm({ ...editForm, version: e.target.value })} /></label>
            <label>Capabilities (comma-separated)<input value={editCapStr} onChange={e => setEditCapStr(e.target.value)} /></label>
            <label>Configuration (JSON)<textarea value={editForm.configuration ? JSON.stringify(editForm.configuration) : ''} onChange={e => { try { setEditForm({ ...editForm, configuration: JSON.parse(e.target.value) }); } catch {} }} /></label>
            <div className="modal-actions">
              <button className="btn" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}