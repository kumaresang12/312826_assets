import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_agents, create_agent, update_agent, delete_agent } from '../api-client';
import type { AgentResponse, CreateAgentInput, UpdateAgentInput } from '../types';
import { AGENT_TYPE_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';

export default function AgentsPage() {
  const navigate = useNavigate();
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingAgent, setEditingAgent] = useState<AgentResponse | null>(null);
  const [form, setForm] = useState<CreateAgentInput>({ name: '', agent_type: 'extractor' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadAgents = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_agents();
      setAgents(data.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAgents(); }, []);

  const handleCreate = () => {
    setEditingAgent(null);
    setForm({ name: '', agent_type: 'extractor' });
    setShowModal(true);
  };

  const handleEdit = (agent: AgentResponse) => {
    setEditingAgent(agent);
    setForm({ name: agent.name, agent_type: agent.agent_type, description: agent.description });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this agent?')) return;
    try {
      await delete_agent(id);
      setToast('Agent deleted');
      loadAgents();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingAgent) {
        const updateData: UpdateAgentInput = { name: form.name, agent_type: form.agent_type, description: form.description };
        await update_agent(editingAgent.id, updateData);
        setToast('Agent updated');
      } else {
        await create_agent(form);
        setToast('Agent created');
      }
      setShowModal(false);
      loadAgents();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const columns: Column<AgentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'agent_type', header: 'Type' },
    { key: 'is_active', header: 'Active', render: (v) => v ? 'Yes' : 'No' },
    { key: 'created_at', header: 'Created' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="action-buttons">
        <button className="btn btn-sm" onClick={() => navigate(`/agents/${row.id}`)}>View</button>
        <button className="btn btn-sm" onClick={() => handleEdit(row)}>Edit</button>
        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>Delete</button>
      </div>
    )}
  ];

  if (loading) return <div className="loading">Loading agents...</div>;
  if (error) return <div className="error">{error}</div>;

  return (
    <div className="page">
      <div className="page-header">
        <h1>Agents</h1>
        <button className="btn btn-primary" onClick={handleCreate}>Create Agent</button>
      </div>
      {agents.length === 0 ? (
        <div className="empty">No agents found.</div>
      ) : (
        <DataTable<AgentResponse> data={agents} columns={columns} />
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{editingAgent ? 'Edit Agent' : 'Create Agent'}</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Name *</label>
                <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Type *</label>
                <select value={form.agent_type} onChange={e => setForm({ ...form, agent_type: e.target.value as typeof form.agent_type })}>
                  {AGENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}