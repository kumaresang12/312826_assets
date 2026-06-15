import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { list_agents, create_agent, get_agent, update_agent, delete_agent, test_agent } from '../api-client';
import type { AgentResponse, AgentCreateRequest, AgentListParams, AgentTestResponse } from '../types';
import { AGENT_TYPE_OPTIONS } from '../types';
export default function AgentsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showTestModal, setShowTestModal] = useState(false);
  const [editingAgent, setEditingAgent] = useState<AgentResponse | null>(null);
  const [detailAgent, setDetailAgent] = useState<AgentResponse | null>(null);
  const [testAgentId, setTestAgentId] = useState<string | null>(null);
  const [testInput, setTestInput] = useState('{}');
  const [testResult, setTestResult] = useState<AgentTestResponse | null>(null);
  const [testing, setTesting] = useState(false);
  const [filters, setFilters] = useState<AgentListParams>({ page: 1, page_size: 20 });
  const [meta, setMeta] = useState({ page: 1, page_size: 20, total_items: 0, total_pages: 0 });
  const [form, setForm] = useState<AgentCreateRequest>({ name: '', description: null, agent_type: 'extractor', config: {}, is_active: true });
  const [configStr, setConfigStr] = useState('{}');
  const loadAgents = async () => {
    setLoading(true);
    try {
      const res = await list_agents(filters);
      setAgents(res.items);
      setMeta(res.meta);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const loadDetail = async (agentId: string) => {
    try {
      const agent = await get_agent(agentId);
      setDetailAgent(agent);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  useEffect(() => {
    if (id) {
      loadDetail(id);
    } else {
      setDetailAgent(null);
      loadAgents();
    }
  }, [id, filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openCreate = () => {
    setEditingAgent(null);
    setForm({ name: '', description: null, agent_type: 'extractor', config: {}, is_active: true });
    setConfigStr('{}');
    setShowModal(true);
  };
  const openEdit = (agent: AgentResponse) => {
    setEditingAgent(agent);
    setForm({ name: agent.name, description: agent.description, agent_type: agent.agent_type, config: agent.config, is_active: agent.is_active });
    setConfigStr(JSON.stringify(agent.config, null, 2));
    setShowModal(true);
  };
  const openTest = (agentId: string) => {
    setTestAgentId(agentId);
    setTestInput('{}');
    setTestResult(null);
    setShowTestModal(true);
  };
  const handleCreate = async () => {
    try {
      const config = JSON.parse(configStr);
      const agent = await create_agent({ ...form, config });
      setAgents([agent, ...agents]);
      setShowModal(false);
      showToast('Agent created', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleUpdate = async () => {
    if (!editingAgent) return;
    try {
      const config = JSON.parse(configStr);
      const updated = await update_agent(editingAgent.id, { ...form, config });
      setAgents(agents.map((a) => (a.id === updated.id ? updated : a)));
      if (detailAgent?.id === updated.id) setDetailAgent(updated);
      setShowModal(false);
      showToast('Agent updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleDelete = async (agentId: string) => {
    if (!window.confirm('Delete this agent?')) return;
    try {
      await delete_agent(agentId);
      setAgents(agents.filter((a) => a.id !== agentId));
      if (detailAgent?.id === agentId) navigate('/agents');
      showToast('Agent deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleTest = async () => {
    if (!testAgentId) return;
    setTesting(true);
    try {
      const input = JSON.parse(testInput);
      const result = await test_agent(testAgentId, { test_input: input });
      setTestResult(result);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setTesting(false);
    }
  };
  const columns: Column<AgentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'agent_type', header: 'Type', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'is_active', header: 'Active', render: (v) => <span className={`pill ${v ? 'pill-active' : 'pill-draft'}`}>{v ? 'Active' : 'Inactive'}</span> },
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
          <button className="btn btn-sm btn-secondary" onClick={() => openTest(row.id)}>🧪</button>
          <button className="btn btn-sm btn-secondary" onClick={() => openEdit(row)}>✏️</button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      ),
    },
  ];
  if (detailAgent) {
    return (
      <div>
        <button className="back-link" onClick={() => navigate('/agents')}>← Back to Agents</button>
        <div className="page-header">
          <div><h1 className="page-title">{detailAgent.name}</h1><p className="page-subtitle">Agent Configuration</p></div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn btn-secondary" onClick={() => openTest(detailAgent.id)}>🧪 Test</button>
            <button className="btn btn-secondary" onClick={() => openEdit(detailAgent)}>✏️ Edit</button>
            <button className="btn btn-danger" onClick={() => handleDelete(detailAgent.id)}>🗑️ Delete</button>
          </div>
        </div>
        <div className="card">
          <div className="card-body">
            <div className="detail-row"><span className="detail-label">Type</span><span className="detail-value"><span className={`pill pill-${detailAgent.agent_type}`}>{detailAgent.agent_type}</span></span></div>
            <div className="detail-row"><span className="detail-label">Active</span><span className="detail-value">{detailAgent.is_active ? 'Yes' : 'No'}</span></div>
            <div className="detail-row"><span className="detail-label">Description</span><span className="detail-value">{detailAgent.description || '—'}</span></div>
            <div className="detail-row"><span className="detail-label">Config</span><pre className="json-preview">{JSON.stringify(detailAgent.config, null, 2)}</pre></div>
          </div>
        </div>
        {showTestModal && (
          <div className="modal-overlay" onClick={() => setShowTestModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header"><h2 className="modal-title">Test Agent</h2><button className="modal-close" onClick={() => setShowTestModal(false)}>×</button></div>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Test Input (JSON)</label><textarea className="textarea" style={{ fontFamily: 'monospace', minHeight: '150px' }} value={testInput} onChange={(e) => setTestInput(e.target.value)} /></div>
                {testResult && (
                  <div className="form-group">
                    <label className="form-label">Result</label>
                    <div style={{ padding: '12px', background: testResult.success ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', borderRadius: '8px' }}>
                      <p><strong>Success:</strong> {testResult.success ? 'Yes' : 'No'}</p>
                      <p><strong>Execution Time:</strong> {testResult.execution_time_ms}ms</p>
                      {testResult.error_message && <p style={{ color: 'var(--accent-red)' }}><strong>Error:</strong> {testResult.error_message}</p>}
                      {testResult.output && <pre className="json-preview">{JSON.stringify(testResult.output, null, 2)}</pre>}
                    </div>
                  </div>
                )}
              </div>
              <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowTestModal(false)}>Close</button><button className="btn btn-primary" onClick={handleTest} disabled={testing}>{testing ? 'Testing...' : 'Run Test'}</button></div>
            </div>
          </div>
        )}
        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header"><h2 className="modal-title">Edit Agent</h2><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Name</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Description</label><textarea className="textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value || null })} /></div>
                <div className="form-group"><label className="form-label required">Type</label><select className="select" value={form.agent_type} onChange={(e) => setForm({ ...form, agent_type: e.target.value as typeof form.agent_type })}>{AGENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Config (JSON)</label><textarea className="textarea" style={{ fontFamily: 'monospace' }} value={configStr} onChange={(e) => setConfigStr(e.target.value)} /></div>
                <div className="form-group"><label className="checkbox-label"><input type="checkbox" className="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />Active</label></div>
              </div>
              <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save</button></div>
            </div>
          </div>
        )}
        {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
      </div>
    );
  }
  return (
    <div>
      <div className="page-header"><div><h1 className="page-title">Agents</h1><p className="page-subtitle">Configure agent components</p></div><button className="btn btn-primary" onClick={openCreate}>+ Create Agent</button></div>
      <div className="card">
        <div className="card-body">
          <div className="filters-bar">
            <input className="input search-input" placeholder="Search agents..." value={filters.search || ''} onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })} />
            <select className="select filter-select" value={filters.agent_type || ''} onChange={(e) => setFilters({ ...filters, agent_type: e.target.value as AgentListParams['agent_type'] || undefined, page: 1 })}><option value="">All Types</option>{AGENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}</select>
            <select className="select filter-select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={(e) => setFilters({ ...filters, is_active: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 })}><option value="">All Status</option><option value="true">Active</option><option value="false">Inactive</option></select>
          </div>
          <DataTable data={agents} columns={columns} loading={loading} onRowClick={(row) => navigate(`/agents/${row.id}`)} />
          {meta.total_pages > 1 && (<div className="pagination"><span className="pagination-info">Page {meta.page} of {meta.total_pages}</span><div className="pagination-controls"><button className="btn btn-sm btn-secondary" disabled={meta.page === 1} onClick={() => setFilters({ ...filters, page: meta.page - 1 })}>Previous</button><button className="btn btn-sm btn-secondary" disabled={meta.page === meta.total_pages} onClick={() => setFilters({ ...filters, page: meta.page + 1 })}>Next</button></div></div>)}
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editingAgent ? 'Edit Agent' : 'Create Agent'}</h2><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value || null })} /></div>
              <div className="form-group"><label className="form-label required">Type</label><select className="select" value={form.agent_type} onChange={(e) => setForm({ ...form, agent_type: e.target.value as typeof form.agent_type })}>{AGENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Config (JSON)</label><textarea className="textarea" style={{ fontFamily: 'monospace' }} value={configStr} onChange={(e) => setConfigStr(e.target.value)} /></div>
              <div className="form-group"><label className="checkbox-label"><input type="checkbox" className="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />Active</label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={editingAgent ? handleUpdate : handleCreate}>{editingAgent ? 'Save' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {showTestModal && (
        <div className="modal-overlay" onClick={() => setShowTestModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Test Agent</h2><button className="modal-close" onClick={() => setShowTestModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Test Input (JSON)</label><textarea className="textarea" style={{ fontFamily: 'monospace', minHeight: '150px' }} value={testInput} onChange={(e) => setTestInput(e.target.value)} /></div>
              {testResult && (
                <div className="form-group">
                  <label className="form-label">Result</label>
                  <div style={{ padding: '12px', background: testResult.success ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', borderRadius: '8px' }}>
                    <p><strong>Success:</strong> {testResult.success ? 'Yes' : 'No'}</p>
                    <p><strong>Execution Time:</strong> {testResult.execution_time_ms}ms</p>
                    {testResult.error_message && <p style={{ color: 'var(--accent-red)' }}><strong>Error:</strong> {testResult.error_message}</p>}
                    {testResult.output && <pre className="json-preview">{JSON.stringify(testResult.output, null, 2)}</pre>}
                  </div>
                </div>
              )}
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowTestModal(false)}>Close</button><button className="btn btn-primary" onClick={handleTest} disabled={testing}>{testing ? 'Testing...' : 'Run Test'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}