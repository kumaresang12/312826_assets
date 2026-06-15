import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_integrations, create_integration, update_integration, delete_integration } from '../api-client';
import type { IntegrationResponse, CreateIntegrationInput, UpdateIntegrationInput } from '../types';
import { INTEGRATION_TYPE_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';

export default function IntegrationsPage() {
  const navigate = useNavigate();
  const [integrations, setIntegrations] = useState<IntegrationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingIntegration, setEditingIntegration] = useState<IntegrationResponse | null>(null);
  const [form, setForm] = useState<CreateIntegrationInput>({ name: '', integration_type: 'webhook' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadIntegrations = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_integrations();
      setIntegrations(data.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadIntegrations(); }, []);

  const handleCreate = () => {
    setEditingIntegration(null);
    setForm({ name: '', integration_type: 'webhook' });
    setShowModal(true);
  };

  const handleEdit = (integration: IntegrationResponse) => {
    setEditingIntegration(integration);
    setForm({ name: integration.name, integration_type: integration.integration_type, description: integration.description });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this integration?')) return;
    try {
      await delete_integration(id);
      setToast('Integration deleted');
      loadIntegrations();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingIntegration) {
        const updateData: UpdateIntegrationInput = { name: form.name, integration_type: form.integration_type, description: form.description };
        await update_integration(editingIntegration.id, updateData);
        setToast('Integration updated');
      } else {
        await create_integration(form);
        setToast('Integration created');
      }
      setShowModal(false);
      loadIntegrations();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const columns: Column<IntegrationResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'integration_type', header: 'Type' },
    { key: 'is_active', header: 'Active', render: (v) => v ? 'Yes' : 'No' },
    { key: 'created_at', header: 'Created' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="action-buttons">
        <button className="btn btn-sm" onClick={() => navigate(`/integrations/${row.id}`)}>View</button>
        <button className="btn btn-sm" onClick={() => handleEdit(row)}>Edit</button>
        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>Delete</button>
      </div>
    )}
  ];

  if (loading) return <div className="loading">Loading integrations...</div>;
  if (error) return <div className="error">{error}</div>;

  return (
    <div className="page">
      <div className="page-header">
        <h1>Integrations</h1>
        <button className="btn btn-primary" onClick={handleCreate}>Create Integration</button>
      </div>
      {integrations.length === 0 ? (
        <div className="empty">No integrations found.</div>
      ) : (
        <DataTable<IntegrationResponse> data={integrations} columns={columns} />
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{editingIntegration ? 'Edit Integration' : 'Create Integration'}</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Name *</label>
                <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Type *</label>
                <select value={form.integration_type} onChange={e => setForm({ ...form, integration_type: e.target.value as typeof form.integration_type })}>
                  {INTEGRATION_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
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