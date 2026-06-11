import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_clients, get_client, create_client, update_client, delete_client } from '../api-client';
import DataTable from '../components/DataTable';
import type { ClientResponse, ClientCreateRequest, ClientUpdateRequest, ClientListParams, ClientStatus } from '../types';
import { CLIENT_STATUS_OPTIONS } from '../types';
export default function ClientsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [selectedClient, setSelectedClient] = useState<ClientResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [filters, setFilters] = useState<ClientListParams>({ search: '' });
  const [form, setForm] = useState<ClientCreateRequest>({ name: '', description: '', contact_email: '', contact_phone: '', status: 'Active' });
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadClients = useCallback(async (params: ClientListParams) => {
    try {
      setLoading(true);
      const cleanParams: ClientListParams = {};
      if (params.search) cleanParams.search = params.search;
      const data = await get_clients(cleanParams);
      setClients(data.items);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  const loadClientDetail = useCallback(async (clientId: string) => {
    try {
      setLoading(true);
      const data = await get_client(clientId);
      setSelectedClient(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    if (id) {
      loadClientDetail(id);
    } else {
      loadClients(filters);
      setSelectedClient(null);
    }
  }, [id, filters, loadClients, loadClientDetail]);
  const handleSearchChange = (value: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value }));
    }, 300);
  };
  const openCreateModal = () => {
    setForm({ name: '', description: '', contact_email: '', contact_phone: '', status: 'Active' });
    setEditMode(false);
    setShowModal(true);
  };
  const openEditModal = (client: ClientResponse) => {
    setForm({
      name: client.name,
      description: client.description || '',
      contact_email: client.contact_email || '',
      contact_phone: client.contact_phone || '',
      status: client.status
    });
    setSelectedClient(client);
    setEditMode(true);
    setShowModal(true);
  };
  const handleSubmit = async () => {
    try {
      if (editMode && selectedClient) {
        const updateData: ClientUpdateRequest = { ...form };
        const updated = await update_client(selectedClient.id, updateData);
        setClients(prev => prev.map(c => c.id === updated.id ? updated : c));
        if (id) setSelectedClient(updated);
        showToast('Client updated successfully', 'success');
      } else {
        const created = await create_client(form);
        setClients(prev => [...prev, created]);
        showToast('Client created successfully', 'success');
      }
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleDelete = async (client: ClientResponse) => {
    if (!window.confirm(`Are you sure you want to delete "${client.name}"?`)) return;
    try {
      await delete_client(client.id);
      setClients(prev => prev.filter(c => c.id !== client.id));
      showToast('Client deleted successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const getStatusPillClass = (status: ClientStatus) => {
    return status === 'Active' ? 'pill-success' : 'pill-gray';
  };
  const columns = [
    { key: 'name' as keyof ClientResponse, header: 'Name' },
    { key: 'contact_email' as keyof ClientResponse, header: 'Email', render: (v: ClientResponse[keyof ClientResponse]) => v || '—' },
    { key: 'contact_phone' as keyof ClientResponse, header: 'Phone', render: (v: ClientResponse[keyof ClientResponse]) => v || '—' },
    {
      key: 'status' as keyof ClientResponse,
      header: 'Status',
      render: (value: ClientResponse[keyof ClientResponse]) => (
        <span className={`pill ${getStatusPillClass(value as ClientStatus)}`}>{value as string}</span>
      )
    }
  ];
  if (id && selectedClient) {
    return (
      <div>
        <div className="page-header">
          <div>
            <h1 className="page-title">Client Details</h1>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn btn-secondary" onClick={() => navigate('/clients')}>← Back</button>
            <button className="btn btn-primary" onClick={() => openEditModal(selectedClient)}>Edit</button>
          </div>
        </div>
        <div className="detail-card">
          <div className="detail-header">
            <div>
              <h2 className="detail-title">{selectedClient.name}</h2>
              <span className={`pill ${getStatusPillClass(selectedClient.status)}`}>{selectedClient.status}</span>
            </div>
          </div>
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Description</div>
              <div className="detail-value">{selectedClient.description || '—'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Contact Email</div>
              <div className="detail-value">{selectedClient.contact_email || '—'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Contact Phone</div>
              <div className="detail-value">{selectedClient.contact_phone || '—'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created At</div>
              <div className="detail-value">{new Date(selectedClient.created_at).toLocaleDateString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Updated At</div>
              <div className="detail-value">{new Date(selectedClient.updated_at).toLocaleDateString()}</div>
            </div>
          </div>
        </div>
        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">Edit Client</h2>
                <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
              </div>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input className="input form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Contact Email</label>
                  <input className="input form-input" type="email" value={form.contact_email} onChange={e => setForm({ ...form, contact_email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Contact Phone</label>
                  <input className="input form-input" value={form.contact_phone} onChange={e => setForm({ ...form, contact_phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="select form-input" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as ClientStatus })}>
                    {CLIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleSubmit} disabled={!form.name}>Save</button>
              </div>
            </div>
          </div>
        )}
        {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
      </div>
    );
  }
  if (error && !loading) {
    return (
      <div className="empty-state">
        <div className="empty-icon">⚠️</div>
        <div className="empty-title">Unable to load clients</div>
        <div className="empty-text">{error}</div>
        <button className="btn btn-primary" onClick={() => loadClients(filters)}>Retry</button>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Clients</h1>
          <p className="page-subtitle">Manage your client relationships</p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Client</button>
      </div>
      <div className="filters-bar">
        <div className="search-input-wrapper">
          <svg className="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            type="text"
            className="input input-with-icon"
            placeholder="Search clients..."
            defaultValue={filters.search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
      </div>
      <DataTable
        data={clients}
        columns={columns}
        loading={loading}
        emptyMessage="No clients found"
        actions={(row) => (
          <>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/clients/${row.id}`)}>View</button>
            <button className="btn btn-ghost btn-sm" onClick={() => openEditModal(row)}>Edit</button>
            <button className="btn btn-ghost btn-sm" style={{ color: 'var(--color-error)' }} onClick={() => handleDelete(row)}>Delete</button>
          </>
        )}
      />
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editMode ? 'Edit Client' : 'Create Client'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="input form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Contact Email</label>
                <input className="input form-input" type="email" value={form.contact_email} onChange={e => setForm({ ...form, contact_email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Contact Phone</label>
                <input className="input form-input" value={form.contact_phone} onChange={e => setForm({ ...form, contact_phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="select form-input" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as ClientStatus })}>
                  {CLIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={!form.name}>{editMode ? 'Save' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}