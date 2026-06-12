import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable from '../components/DataTable';
import { get_clients, get_client, create_client, update_client, delete_client } from '../api-client';
import type { ClientResponse, ClientCreateRequest, ClientUpdateRequest, ClientStatus } from '../types';
import { CLIENT_STATUS_OPTIONS } from '../types';
export default function ClientsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [selectedClient, setSelectedClient] = useState<ClientResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingClient, setEditingClient] = useState<ClientResponse | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [form, setForm] = useState<ClientCreateRequest>({
    name: '',
    industry: '',
    contact_email: '',
    contact_phone: '',
    status: 'Active',
  });
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadClients = async (searchTerm = '') => {
    try {
      setLoading(true);
      const data = await get_clients({ search: searchTerm || undefined });
      setClients(data.items);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadClients();
  }, []);
  useEffect(() => {
    if (id) {
      const loadDetail = async () => {
        try {
          setDetailLoading(true);
          const data = await get_client(id);
          setSelectedClient(data);
        } catch (e) {
          showToast((e as Error).message, 'error');
          navigate('/clients');
        } finally {
          setDetailLoading(false);
        }
      };
      loadDetail();
    } else {
      setSelectedClient(null);
    }
  }, [id, navigate]);
  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      loadClients(value);
    }, 300);
  };
  const handleOpenCreate = () => {
    setEditingClient(null);
    setForm({ name: '', industry: '', contact_email: '', contact_phone: '', status: 'Active' });
    setShowModal(true);
  };
  const handleOpenEdit = (client: ClientResponse) => {
    setEditingClient(client);
    setForm({
      name: client.name,
      industry: client.industry,
      contact_email: client.contact_email || '',
      contact_phone: client.contact_phone || '',
      status: client.status,
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingClient) {
        const updateData: ClientUpdateRequest = { ...form };
        if (!updateData.contact_email) delete updateData.contact_email;
        if (!updateData.contact_phone) delete updateData.contact_phone;
        const updated = await update_client(editingClient.id, updateData);
        setClients((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
        if (selectedClient?.id === updated.id) setSelectedClient(updated);
        showToast('Client updated', 'success');
      } else {
        const createData: ClientCreateRequest = { ...form };
        if (!createData.contact_email) delete createData.contact_email;
        if (!createData.contact_phone) delete createData.contact_phone;
        const created = await create_client(createData);
        setClients((prev) => [created, ...prev]);
        showToast('Client created', 'success');
      }
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (client: ClientResponse) => {
    if (!window.confirm(`Delete client "${client.name}"?`)) return;
    try {
      await delete_client(client.id);
      setClients((prev) => prev.filter((c) => c.id !== client.id));
      if (selectedClient?.id === client.id) navigate('/clients');
      showToast('Client deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  if (id && selectedClient) {
    return (
      <div>
        <div className="page-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button className="btn btn-ghost btn-icon" onClick={() => navigate('/clients')}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
            </button>
            <h2 className="page-title">{selectedClient.name}</h2>
            <span className={`badge ${selectedClient.status === 'Active' ? 'badge-success' : 'badge-gray'}`}>
              {selectedClient.status}
            </span>
          </div>
          <button className="btn btn-primary" onClick={() => handleOpenEdit(selectedClient)}>
            Edit Client
          </button>
        </div>
        {detailLoading ? (
          <div className="card">
            <div className="detail-grid">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="detail-item">
                  <div className="loading-skeleton" style={{ width: '80px', height: '12px', marginBottom: '8px' }} />
                  <div className="loading-skeleton" style={{ width: '140px', height: '20px' }} />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="card">
            <div className="detail-grid">
              <div className="detail-item">
                <div className="detail-label">Name</div>
                <div className="detail-value">{selectedClient.name}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Industry</div>
                <div className="detail-value">{selectedClient.industry}</div>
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
                <div className="detail-label">Status</div>
                <div className="detail-value">
                  <span className={`badge ${selectedClient.status === 'Active' ? 'badge-success' : 'badge-gray'}`}>
                    {selectedClient.status}
                  </span>
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Created</div>
                <div className="detail-value">{new Date(selectedClient.created_at).toLocaleString()}</div>
              </div>
            </div>
          </div>
        )}
        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">Edit Client</h3>
                <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="form-group">
                    <label className="form-label required">Name</label>
                    <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Industry</label>
                    <input className="input" required value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Contact Email</label>
                    <input className="input" type="email" value={form.contact_email} onChange={(e) => setForm({ ...form, contact_email: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Contact Phone</label>
                    <input className="input" value={form.contact_phone} onChange={(e) => setForm({ ...form, contact_phone: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ClientStatus })}>
                      {CLIENT_STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
                </div>
              </form>
            </div>
          </div>
        )}
        {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
      </div>
    );
  }
  const columns = [
    { key: 'name' as keyof ClientResponse, header: 'Name' },
    { key: 'industry' as keyof ClientResponse, header: 'Industry' },
    { key: 'contact_email' as keyof ClientResponse, header: 'Email', render: (v: ClientResponse[keyof ClientResponse]) => v || '—' },
    {
      key: 'status' as keyof ClientResponse,
      header: 'Status',
      render: (v: ClientResponse[keyof ClientResponse]) => {
        const status = v as ClientStatus;
        return <span className={`badge ${status === 'Active' ? 'badge-success' : 'badge-gray'}`}>{status}</span>;
      },
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Clients</h2>
        <button className="btn btn-primary" onClick={handleOpenCreate}>+ Add Client</button>
      </div>
      <div className="filters-bar">
        <div className="search-input-wrapper">
          <svg className="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
          <input type="text" className="input" placeholder="Search clients..." value={search} onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
      </div>
      {error ? (
        <div className="empty-state">
          <div className="empty-state-icon">⚠️</div>
          <div className="empty-state-title">Unable to load clients</div>
          <div className="empty-state-text">{error}</div>
          <button className="btn btn-primary" style={{ marginTop: '16px' }} onClick={() => loadClients()}>Retry</button>
        </div>
      ) : (
        <DataTable
          data={clients}
          columns={columns}
          loading={loading}
          emptyMessage="No clients found"
          actions={(row) => (
            <>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={() => navigate(`/clients/${row.id}`)} title="View">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </button>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={() => handleOpenEdit(row)} title="Edit">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                  <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                </svg>
              </button>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={() => handleDelete(row)} title="Delete">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                </svg>
              </button>
            </>
          )}
        />
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingClient ? 'Edit Client' : 'New Client'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Industry</label>
                  <input className="input" required value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Contact Email</label>
                  <input className="input" type="email" value={form.contact_email} onChange={(e) => setForm({ ...form, contact_email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Contact Phone</label>
                  <input className="input" value={form.contact_phone} onChange={(e) => setForm({ ...form, contact_phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ClientStatus })}>
                    {CLIENT_STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : editingClient ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}