import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { list_integrations, create_integration, get_integration, update_integration, delete_integration, test_integration } from '../api-client';
import type { IntegrationResponse, IntegrationCreateRequest, IntegrationListParams, IntegrationType } from '../types';
import { INTEGRATION_TYPE_OPTIONS } from '../types';

export default function IntegrationsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [integrations, setIntegrations] = useState<IntegrationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<IntegrationListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingIntegration, setEditingIntegration] = useState<IntegrationResponse | null>(null);
  const [detailIntegration, setDetailIntegration] = useState<IntegrationResponse | null>(null);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [form, setForm] = useState<IntegrationCreateRequest>({
    name: '',
    integration_type: 'webhook',
    config: {}
  });

  const loadIntegrations = async (params: IntegrationListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await list_integrations(params);
      setIntegrations(response.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIntegrations(filters);
  }, [filters]);

  useEffect(() => {
    if (id) {
      const loadDetail = async () => {
        try {
          const integration = await get_integration(id);
          setDetailIntegration(integration);
        } catch (e) {
          setToast((e as Error).message);
        }
      };
      loadDetail();
    } else {
      setDetailIntegration(null);
    }
  }, [id]);

  const handleCreate = async () => {
    try {
      await create_integration(form);
      setToast('Integration created successfully');
      setShowCreateModal(false);
      setForm({ name: '', integration_type: 'webhook', config: {} });
      loadIntegrations(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleUpdate = async () => {
    if (!editingIntegration) return;
    try {
      await update_integration(editingIntegration.id, form);
      setToast('Integration updated successfully');
      setEditingIntegration(null);
      loadIntegrations(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (integrationId: string) => {
    if (!window.confirm('Are you sure you want to delete this integration?')) return;
    try {
      await delete_integration(integrationId);
      setToast('Integration deleted successfully');
      loadIntegrations(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleTest = async (integrationId: string) => {
    setTestingId(integrationId);
    try {
      const result = await test_integration(integrationId);
      setToast(result.success ? 'Integration test passed' : `Test failed: ${result.message}`);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setTestingId(null);
    }
  };

  const openEdit = (integration: IntegrationResponse) => {
    setEditingIntegration(integration);
    setForm({
      name: integration.name,
      integration_type: integration.integration_type,
      config: integration.config || {}
    });
  };

  const columns: Column<IntegrationResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'integration_type', header: 'Type' },
    { key: 'is_active', header: 'Active', render: (val) => val ? 'Yes' : 'No' },
    { key: 'created_at', header: 'Created', render: (val) => new Date(val as string).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button onClick={() => navigate(`/integrations/${row.id}`)} className="btn-secondary">View</button>
          <button onClick={() => openEdit(row)} className="btn-secondary">Edit</button>
          <button onClick={() => handleTest(row.id)} disabled={testingId === row.id} className="btn-secondary">
            {testingId === row.id ? 'Testing...' : 'Test'}
          </button>
          <button onClick={() => handleDelete(row.id)} className="btn-danger">Delete</button>
        </div>
      )
    }
  ];

  if (detailIntegration) {
    return (
      <div className="page-container">
        <div className="page-header">
          <button onClick={() => navigate('/integrations')} className="btn-secondary">← Back</button>
          <h1>{detailIntegration.name}</h1>
          <button onClick={() => openEdit(detailIntegration)} className="btn-primary">Edit</button>
        </div>
        <div className="detail-card">
          <div className="detail-row"><span className="detail-label">ID:</span><span>{detailIntegration.id}</span></div>
          <div className="detail-row"><span className="detail-label">Type:</span><span>{detailIntegration.integration_type}</span></div>
          <div className="detail-row"><span className="detail-label">Active:</span><span>{detailIntegration.is_active ? 'Yes' : 'No'}</span></div>
          <div className="detail-row"><span className="detail-label">Created:</span><span>{new Date(detailIntegration.created_at).toLocaleString()}</span></div>
          <div className="detail-row"><span className="detail-label">Updated:</span><span>{new Date(detailIntegration.updated_at).toLocaleString()}</span></div>
        </div>
        {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Integrations</h1>
        <button onClick={() => setShowCreateModal(true)} className="btn-primary">Create Integration</button>
      </div>
      <div className="filters-bar">
        <select
          value={filters.integration_type || ''}
          onChange={(e) => setFilters({ ...filters, integration_type: (e.target.value || undefined) as IntegrationType | undefined })}
        >
          <option value="">All Types</option>
          {INTEGRATION_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select
          value={filters.is_active === undefined ? '' : String(filters.is_active)}
          onChange={(e) => setFilters({ ...filters, is_active: e.target.value === '' ? undefined : e.target.value === 'true' })}
        >
          <option value="">All Status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>
      {loading && <div className="loading">Loading...</div>}
      {error && <div className="error">{error}</div>}
      {!loading && !error && integrations.length === 0 && <div className="empty-state">No integrations found.</div>}
      {!loading && !error && integrations.length > 0 && (
        <DataTable<IntegrationResponse> data={integrations} columns={columns} />
      )}
      {(showCreateModal || editingIntegration) && (
        <div className="modal-overlay" onClick={() => { setShowCreateModal(false); setEditingIntegration(null); }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{editingIntegration ? 'Edit Integration' : 'Create Integration'}</h2>
            <div className="form-group">
              <label>Name *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Type *</label>
              <select
                value={form.integration_type}
                onChange={(e) => setForm({ ...form, integration_type: e.target.value as typeof form.integration_type })}
              >
                {INTEGRATION_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="modal-actions">
              <button onClick={() => { setShowCreateModal(false); setEditingIntegration(null); }} className="btn-secondary">Cancel</button>
              <button onClick={editingIntegration ? handleUpdate : handleCreate} className="btn-primary">
                {editingIntegration ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}