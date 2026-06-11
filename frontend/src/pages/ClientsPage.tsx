import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_clients, get_client, create_client, update_client, delete_client } from '../api-client';
import type { ClientResponse, ClientCreateRequest, ClientUpdateRequest, ClientListParams } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function ClientsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [selectedClient, setSelectedClient] = useState<ClientResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [filters, setFilters] = useState<ClientListParams>({ search: '', page: 1, page_size: 50 });
  const [form, setForm] = useState<ClientCreateRequest>({ name: '', description: '', contact_email: '', contact_phone: '', is_active: true });
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loadClients = useCallback(async (params: ClientListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_clients(params);
      setClients(data.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  const loadClientDetail = useCallback(async (clientId: string) => {
    setDetailLoading(true);
    try {
      const data = await get_client(clientId);
      setSelectedClient(data);
    } catch (e) {
      setToast((e as Error).message);
      navigate('/clients');
    } finally {
      setDetailLoading(false);
    }
  }, [navigate]);
  useEffect(() => {
    if (id) {
      loadClientDetail(id);
    } else {
      setSelectedClient(null);
      loadClients(filters);
    }
  }, [id, filters, loadClients, loadClientDetail]);
  const handleSearchChange = (value: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value, page: 1 }));
    }, 300);
  };
  const openCreateModal = () => {
    setForm({ name: '', description: '', contact_email: '', contact_phone: '', is_active: true });
    setEditMode(false);
    setShowModal(true);
  };
  const openEditModal = (client: ClientResponse) => {
    setForm({
      name: client.name,
      description: client.description || '',
      contact_email: client.contact_email || '',
      contact_phone: client.contact_phone || '',
      is_active: client.is_active
    });
    setSelectedClient(client);
    setEditMode(true);
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editMode && selectedClient) {
        const updated = await update_client(selectedClient.id, form as ClientUpdateRequest);
        setClients(prev => prev.map(c => c.id === updated.id ? updated : c));
        if (id) setSelectedClient(updated);
        setToast('Client updated successfully');
      } else {
        const created = await create_client(form);
        setClients(prev => [created, ...prev]);
        setToast('Client created successfully');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
      setTimeout(() => setToast(null), 3000);
    }
  };
  const handleDelete = async (client: ClientResponse) => {
    if (!window.confirm(`Delete client "${client.name}"?`)) return;
    try {
      await delete_client(client.id);
      setClients(prev => prev.filter(c => c.id !== client.id));
      setToast('Client deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
    setTimeout(() => setToast(null), 3000);
  };
  const columns: Column<ClientResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'contact_email', header: 'Email', render: v => v || '—' },
    { key: 'contact_phone', header: 'Phone', render: v => v || '—' },
    {
      key: 'is_active',
      header: 'Status',
      render: (_, row) => (
        <span className={`pill ${row.is_active ? 'badge-active' : 'badge-inactive'}`}>
          {row.is_active ? 'Active' : 'Inactive'}
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      sortable: false,
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-secondary" onClick={() => navigate(`/clients/${row.id}`)}>View</button>
          <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
          </button>
          <button className="btn-icon" onClick={() => handleDelete(row)} title="Delete">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
            </svg>
          </button>
        </div>
      )
    }
  ];
  if (id && selectedClient) {
    return (
      <div className="detail-page">
        <div className="detail-header">
          <button className="btn btn-secondary" onClick={() => navigate('/clients')}>← Back</button>
          <button className="btn btn-primary" onClick={() => openEditModal(selectedClient)}>Edit</button>
        </div>
        {detailLoading ? (
          <div className="loading-spinner"><div className="spinner" /></div>
        ) : (
          <div className="card">
            <h3 style={{ marginBottom: 24 }}>{selectedClient.name}</h3>
            <div className="detail-grid">
              <div className="detail-field">
                <label>Email</label>
                <p>{selectedClient.contact_email || '—'}</p>
              </div>
              <div className="detail-field">
                <label>Phone</label>
                <p>{selectedClient.contact_phone || '—'}</p>
              </div>
              <div className="detail-field">
                <label>Status</label>
                <p><span className={`pill ${selectedClient.is_active ? 'badge-active' : 'badge-inactive'}`}>
                  {selectedClient.is_active ? 'Active' : 'Inactive'}
                </span></p>
              </div>
              <div className="detail-field">
                <label>Created</label>
                <p>{new Date(selectedClient.created_at).toLocaleDateString()}</p>
              </div>
            </div>
            {selectedClient.description && (
              <div className="detail-field" style={{ marginTop: 16 }}>
                <label>Description</label>
                <p>{selectedClient.description}</p>
              </div>
            )}
          </div>
        )}
        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3>Edit Client</h3>
                <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label>Name *</label>
                  <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label>Description</label>
                  <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Email</label>
                  <input type="email" value={form.contact_email} onChange={e => setForm({ ...form, contact_email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Phone</label>
                  <input type="text" value={form.contact_phone} onChange={e => setForm({ ...form, contact_phone: e.target.value })} />
                </div>
                <div className="form-group form-group-checkbox">
                  <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
                  <label>Active</label>
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
        {toast && <div className="toast">{toast}</div>}
      </div>
    );
  }
  return (
    <div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search clients..."
          defaultValue={filters.search}
          onChange={e => handleSearchChange(e.target.value)}
        />
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Client</button>
      </div>
      {error ? (
        <div className="error-state">
          <p>Unable to load clients. {error}</p>
          <button className="btn btn-primary" onClick={() => loadClients(filters)}>Retry</button>
        </div>
      ) : (
        <DataTable data={clients} columns={columns} loading={loading} emptyMessage="No clients found" />
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editMode ? 'Edit Client' : 'Add Client'}</h3>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Name *</label>
                <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input type="email" value={form.contact_email} onChange={e => setForm({ ...form, contact_email: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Phone</label>
                <input type="text" value={form.contact_phone} onChange={e => setForm({ ...form, contact_phone: e.target.value })} />
              </div>
              <div className="form-group form-group-checkbox">
                <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
                <label>Active</label>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : editMode ? 'Save' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}