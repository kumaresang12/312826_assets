import React, { useState, useEffect } from 'react';
import { list_office_clusters, create_office_cluster, update_office_cluster, delete_office_cluster } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { OfficeClusterResponse, OfficeClusterCreate, OfficeClusterUpdate, ClustersListParams } from '../types';
import { CLUSTER_STATUS_OPTIONS } from '../types';
export default function ClustersPage() {
  const [clusters, setClusters] = useState<OfficeClusterResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ClustersListParams>({ page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<OfficeClusterResponse | null>(null);
  const [formData, setFormData] = useState<OfficeClusterCreate>({
    name: '', address: '', delivery_zone: ''
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async (params: ClustersListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_office_clusters(params);
      setClusters(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openCreate = () => {
    setEditItem(null);
    setFormData({ name: '', address: '', delivery_zone: '' });
    setModalOpen(true);
  };
  const openEdit = (cluster: OfficeClusterResponse) => {
    setEditItem(cluster);
    setFormData({
      name: cluster.name,
      address: cluster.address,
      delivery_zone: cluster.delivery_zone,
      total_employees: cluster.total_employees || undefined,
      contact_person: cluster.contact_person || undefined,
      contact_email: cluster.contact_email || undefined,
      contact_phone: cluster.contact_phone || undefined,
      has_lobby_delivery: cluster.has_lobby_delivery,
      has_digital_locker: cluster.has_digital_locker,
      status: cluster.status
    });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_office_cluster(editItem.id, formData as OfficeClusterUpdate);
        setClusters(prev => prev.map(c => c.id === updated.id ? updated : c));
        setToast('Cluster updated');
      } else {
        const created = await create_office_cluster(formData);
        setClusters(prev => [created, ...prev]);
        setToast('Cluster created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this cluster?')) return;
    try {
      await delete_office_cluster(id);
      setClusters(prev => prev.filter(c => c.id !== id));
      setToast('Cluster deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (cluster: OfficeClusterResponse, status: OfficeClusterResponse['status']) => {
    try {
      const updated = await update_office_cluster(cluster.id, { status });
      setClusters(prev => prev.map(c => c.id === updated.id ? updated : c));
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const statusPillClass = (status: string) => {
    switch (status) {
      case 'active': return 'pill-green';
      case 'inactive': return 'pill-gray';
      default: return 'pill-gray';
    }
  };
  const columns: Column<OfficeClusterResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'delivery_zone', header: 'Zone' },
    { key: 'total_employees', header: 'Employees' },
    { key: 'has_lobby_delivery', header: 'Lobby', render: v => v ? '✓' : '—' },
    { key: 'has_digital_locker', header: 'Locker', render: v => v ? '✓' : '—' },
    {
      key: 'status', header: 'Status', render: (v, row) => (
        <select
          className="inline-select"
          value={v as string}
          onClick={e => e.stopPropagation()}
          onChange={e => handleStatusChange(row, e.target.value as OfficeClusterResponse['status'])}
        >
          {CLUSTER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      )
    },
    { key: 'active_subscriptions', header: 'Subscriptions' },
    { key: 'total_orders_today', header: 'Orders Today' },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions" onClick={e => e.stopPropagation()}>
          <button className="btn-icon" onClick={() => openEdit(row)}>✏️</button>
          <button className="btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Office Clusters</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Cluster</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="input"
          placeholder="Search..."
          value={filters.search || ''}
          onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })}
        />
        <select
          className="select"
          value={filters.status || ''}
          onChange={e => setFilters({ ...filters, status: e.target.value as ClustersListParams['status'] || undefined, page: 1 })}
        >
          <option value="">All Status</option>
          {CLUSTER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <button className="btn btn-secondary" onClick={() => loadData(filters)}>🔄</button>
      </div>
      <div className="card">
        <div className="card-body">
          {loading ? (
            <div className="loading"><div className="spinner"></div>Loading...</div>
          ) : error ? (
            <div className="error">{error}</div>
          ) : (
            <>
              <DataTable data={clusters} columns={columns} keyField="id" />
              <div className="pagination">
                <span className="pagination-info">Showing {clusters.length} of {total}</span>
                <div className="pagination-buttons">
                  <button className="btn btn-secondary btn-sm" disabled={(filters.page || 1) <= 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
                  <button className="btn btn-secondary btn-sm" disabled={clusters.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Cluster' : 'Add Cluster'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span>*</span></label>
                  <input className="form-input" required value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Address <span>*</span></label>
                  <input className="form-input" required value={formData.address} onChange={e => setFormData({ ...formData, address: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Delivery Zone <span>*</span></label>
                  <input className="form-input" required value={formData.delivery_zone} onChange={e => setFormData({ ...formData, delivery_zone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Total Employees</label>
                  <input className="form-input" type="number" min={0} value={formData.total_employees || ''} onChange={e => setFormData({ ...formData, total_employees: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Contact Person</label>
                  <input className="form-input" value={formData.contact_person || ''} onChange={e => setFormData({ ...formData, contact_person: e.target.value || undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Contact Email</label>
                  <input className="form-input" type="email" value={formData.contact_email || ''} onChange={e => setFormData({ ...formData, contact_email: e.target.value || undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Contact Phone</label>
                  <input className="form-input" value={formData.contact_phone || ''} onChange={e => setFormData({ ...formData, contact_phone: e.target.value || undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-checkbox">
                    <input type="checkbox" checked={formData.has_lobby_delivery || false} onChange={e => setFormData({ ...formData, has_lobby_delivery: e.target.checked })} />
                    Has Lobby Delivery
                  </label>
                </div>
                <div className="form-group">
                  <label className="form-checkbox">
                    <input type="checkbox" checked={formData.has_digital_locker || false} onChange={e => setFormData({ ...formData, has_digital_locker: e.target.checked })} />
                    Has Digital Locker
                  </label>
                </div>
                {editItem && (
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={formData.status || 'active'} onChange={e => setFormData({ ...formData, status: e.target.value as OfficeClusterCreate['status'] })}>
                      {CLUSTER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}