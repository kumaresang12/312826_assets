import { useState, useEffect } from 'react';
import { list_agents, create_agent, update_agent, delete_agent } from '../api-client';
import type { AgentResponse, AgentCreate, AgentUpdate, AgentListParams } from '../types';
import { AGENT_TIER_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function AgentsPage() {
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<AgentListParams>({ search: '', tier: undefined, is_available: undefined });
  const [showModal, setShowModal] = useState(false);
  const [editingAgent, setEditingAgent] = useState<AgentResponse | null>(null);
  const [form, setForm] = useState<AgentCreate>({ name: '', email: '', tier: 't1', skills: [], max_queue_size: 10, is_available: true });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [skillsInput, setSkillsInput] = useState('');
  const loadAgents = async (params: AgentListParams, p: number) => {
    setLoading(true);
    setError(null);
    try {
      const cleanParams: AgentListParams = { ...params, page: p, page_size: 20 };
      Object.keys(cleanParams).forEach(k => {
        const key = k as keyof AgentListParams;
        if (cleanParams[key] === '' || cleanParams[key] === undefined) delete cleanParams[key];
      });
      const data = await list_agents(cleanParams);
      setAgents(data.items);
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
    loadAgents(filters, page);
  }, [filters, page]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: value }));
      setPage(1);
    }, 300);
    setDebounce(timer);
  };
  const openCreateModal = () => {
    setEditingAgent(null);
    setForm({ name: '', email: '', tier: 't1', skills: [], max_queue_size: 10, is_available: true });
    setSkillsInput('');
    setShowModal(true);
  };
  const openEditModal = (agent: AgentResponse) => {
    setEditingAgent(agent);
    setForm({ name: agent.name, email: agent.email, tier: agent.tier, skills: agent.skills, max_queue_size: agent.max_queue_size, is_available: agent.is_available });
    setSkillsInput(agent.skills.join(', '));
    setShowModal(true);
  };
  const handleSave = async () => {
    setSaving(true);
    const skills = skillsInput.split(',').map(s => s.trim()).filter(Boolean);
    try {
      if (editingAgent) {
        const updateData: AgentUpdate = { ...form, skills };
        await update_agent(editingAgent.id, updateData);
        setToast('Agent updated successfully');
      } else {
        await create_agent({ ...form, skills });
        setToast('Agent created successfully');
      }
      setShowModal(false);
      loadAgents(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (agent: AgentResponse) => {
    if (!window.confirm(`Delete agent "${agent.name}"?`)) return;
    try {
      await delete_agent(agent.id);
      setToast('Agent deleted successfully');
      loadAgents(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleToggleAvailability = async (agent: AgentResponse) => {
    try {
      await update_agent(agent.id, { is_available: !agent.is_available });
      loadAgents(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<AgentResponse>[] = [
    { key: 'name', header: 'Name', render: (v) => <span style={{ fontWeight: 500 }}>{String(v)}</span> },
    { key: 'email', header: 'Email' },
    { key: 'tier', header: 'Tier', render: (v) => <span className={`pill pill-${v}`}>{String(v).toUpperCase()}</span> },
    { key: 'skills', header: 'Skills', render: (v) => {
      const skills = v as string[];
      return skills.length > 0 ? <div className="skills-list">{skills.slice(0, 3).map(s => <span key={s} className="skill-tag">{s}</span>)}{skills.length > 3 && <span className="skill-tag">+{skills.length - 3}</span>}</div> : '-';
    }},
    { key: 'current_queue_count', header: 'Queue', render: (v, row) => `${v}/${row.max_queue_size}` },
    { key: 'is_available', header: 'Status', render: (v, row) => (
      <span onClick={(e) => { e.stopPropagation(); handleToggleAvailability(row); }} style={{ cursor: 'pointer' }}>
        <span className={`availability-dot ${v ? 'available' : 'unavailable'}`}></span>
        {v ? 'Available' : 'Unavailable'}
      </span>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Agents ({total})</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Agent</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search agents..." onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.tier || ''} onChange={(e) => { setFilters(f => ({ ...f, tier: e.target.value as AgentListParams['tier'] || undefined })); setPage(1); }}>
          <option value="">All Tiers</option>
          {AGENT_TIER_OPTIONS.map(t => <option key={t} value={t}>{t.toUpperCase()}</option>)}
        </select>
        <select className="filter-select" value={filters.is_available === undefined ? '' : filters.is_available ? 'true' : 'false'} onChange={(e) => { setFilters(f => ({ ...f, is_available: e.target.value === '' ? undefined : e.target.value === 'true' })); setPage(1); }}>
          <option value="">All Availability</option>
          <option value="true">Available</option>
          <option value="false">Unavailable</option>
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading agents...</div> : (
        <div className="card">
          <DataTable
            data={agents}
            columns={columns}
            actions={(row) => (
              <div className="actions-row">
                <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>Edit</button>
                <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row)}>Delete</button>
              </div>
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
              <h2 className="modal-title">{editingAgent ? 'Edit Agent' : 'Add Agent'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input type="text" className="form-input" value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Email</label><input type="email" className="form-input" value={form.email} onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Tier</label><select className="form-select" value={form.tier} onChange={(e) => setForm(f => ({ ...f, tier: e.target.value as AgentCreate['tier'] }))}>{AGENT_TIER_OPTIONS.map(t => <option key={t} value={t}>{t.toUpperCase()}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Skills (comma separated)</label><input type="text" className="form-input" value={skillsInput} onChange={(e) => setSkillsInput(e.target.value)} placeholder="e.g. billing, technical, sales" /></div>
              <div className="form-group"><label className="form-label">Max Queue Size</label><input type="number" className="form-input" value={form.max_queue_size} onChange={(e) => setForm(f => ({ ...f, max_queue_size: Number(e.target.value) }))} min={1} max={20} /></div>
              <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={form.is_available} onChange={(e) => setForm(f => ({ ...f, is_available: e.target.checked }))} /><span>Available for assignment</span></label></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving || !form.name || !form.email}>{saving ? 'Saving...' : editingAgent ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}