import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_subscriptions, create_subscription, update_subscription, delete_subscription, list_office_clusters } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { SubscriptionResponse, SubscriptionCreate, SubscriptionUpdate, SubscriptionsListParams, OfficeClusterResponse } from '../types';
import { PLAN_TYPE_OPTIONS, SUBSCRIPTION_STATUS_OPTIONS } from '../types';
export default function SubscriptionsPage() {
  const [searchParams] = useSearchParams();
  const [subscriptions, setSubscriptions] = useState<SubscriptionResponse[]>([]);
  const [clusters, setClusters] = useState<OfficeClusterResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const initialFilters: SubscriptionsListParams = {
    page: 1,
    page_size: 20,
    status: searchParams.get('status') as SubscriptionsListParams['status'] || undefined
  };
  const [filters, setFilters] = useState<SubscriptionsListParams>(initialFilters);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<SubscriptionResponse | null>(null);
  const [formData, setFormData] = useState<SubscriptionCreate>({
    customer_name: '', customer_email: '', plan_type: 'office_pass'
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async (params: SubscriptionsListParams) => {
    setLoading(true);
    setError(null);
    try {
      const [subsRes, clustersRes] = await Promise.all([
        list_subscriptions(params),
        list_office_clusters({ status: 'active', page_size: 100 })
      ]);
      setSubscriptions(subsRes.items);
      setTotal(subsRes.total);
      setClusters(clustersRes.items);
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
    setFormData({ customer_name: '', customer_email: '', plan_type: 'office_pass' });
    setModalOpen(true);
  };
  const openEdit = (sub: SubscriptionResponse) => {
    setEditItem(sub);
    setFormData({
      customer_name: sub.customer_name,
      customer_email: sub.customer_email,
      customer_phone: sub.customer_phone || undefined,
      plan_type: sub.plan_type,
      corporate_name: sub.corporate_name || undefined,
      cluster_id: sub.cluster_id || undefined
    });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const updateData: SubscriptionUpdate = { plan_type: formData.plan_type };
        const updated = await update_subscription(editItem.id, updateData);
        setSubscriptions(prev => prev.map(s => s.id === updated.id ? updated : s));
        setToast('Subscription updated');
      } else {
        const created = await create_subscription(formData);
        setSubscriptions(prev => [created, ...prev]);
        setToast('Subscription created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Cancel this subscription?')) return;
    try {
      await delete_subscription(id);
      setSubscriptions(prev => prev.filter(s => s.id !== id));
      setToast('Subscription cancelled');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (sub: SubscriptionResponse, status: SubscriptionResponse['status']) => {
    try {
      const updated = await update_subscription(sub.id, { status });
      setSubscriptions(prev => prev.map(s => s.id === updated.id ? updated : s));
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const toggleAutoRenew = async (sub: SubscriptionResponse) => {
    try {
      const updated = await update_subscription(sub.id, { auto_renew: !sub.auto_renew });
      setSubscriptions(prev => prev.map(s => s.id === updated.id ? updated : s));
      setToast('Auto-renew updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const formatCurrency = (n: number) => `₹${n.toFixed(2)}`;
  const statusPillClass = (status: string) => {
    switch (status) {
      case 'active': return 'pill-green';
      case 'expired': return 'pill-gray';
      case 'cancelled': return 'pill-red';
      case 'pending': return 'pill-yellow';
      default: return 'pill-gray';
    }
  };
  const planPillClass = (plan: string) => {
    switch (plan) {
      case 'office_pass': return 'pill-blue';
      case 'premium_pass': return 'pill-purple';
      case 'corporate_pass': return 'pill-gold';
      default: return 'pill-gray';
    }
  };
  const columns: Column<SubscriptionResponse>[] = [
    { key: 'customer_name', header: 'Customer' },
    { key: 'customer_email', header: 'Email' },
    { key: 'plan_type', header: 'Plan', render: v => <span className={`pill ${planPillClass(v as string)}`}>{v}</span> },
    { key: 'plan_price', header: 'Price', render: v => formatCurrency(v as number) },
    {
      key: 'status', header: 'Status', render: (v, row) => (
        <select
          className="inline-select"
          value={v as string}
          onClick={e => e.stopPropagation()}
          onChange={e => handleStatusChange(row, e.target.value as SubscriptionResponse['status'])}
        >
          {SUBSCRIPTION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      )
    },
    { key: 'start_date', header: 'Start Date' },
    { key: 'end_date', header: 'End Date' },
    { key: 'total_orders', header: 'Orders' },
    {
      key: 'auto_renew', header: 'Auto Renew', render: (v, row) => (
        <div className={`toggle ${v ? 'active' : ''}`} onClick={e => { e.stopPropagation(); toggleAutoRenew(row); }}></div>
      )
    },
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
        <h1 className="page-title">Subscriptions</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Subscription</button>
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
          value={filters.plan_type || ''}
          onChange={e => setFilters({ ...filters, plan_type: e.target.value as SubscriptionsListParams['plan_type'] || undefined, page: 1 })}
        >
          <option value="">All Plans</option>
          {PLAN_TYPE_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select
          className="select"
          value={filters.status || ''}
          onChange={e => setFilters({ ...filters, status: e.target.value as SubscriptionsListParams['status'] || undefined, page: 1 })}
        >
          <option value="">All Status</option>
          {SUBSCRIPTION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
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
              <DataTable data={subscriptions} columns={columns} keyField="id" />
              <div className="pagination">
                <span className="pagination-info">Showing {subscriptions.length} of {total}</span>
                <div className="pagination-buttons">
                  <button className="btn btn-secondary btn-sm" disabled={(filters.page || 1) <= 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
                  <button className="btn btn-secondary btn-sm" disabled={subscriptions.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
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
              <h2 className="modal-title">{editItem ? 'Edit Subscription' : 'Add Subscription'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Customer Name <span>*</span></label>
                  <input className="form-input" required value={formData.customer_name} onChange={e => setFormData({ ...formData, customer_name: e.target.value })} disabled={!!editItem} />
                </div>
                <div className="form-group">
                  <label className="form-label">Customer Email <span>*</span></label>
                  <input className="form-input" type="email" required value={formData.customer_email} onChange={e => setFormData({ ...formData, customer_email: e.target.value })} disabled={!!editItem} />
                </div>
                <div className="form-group">
                  <label className="form-label">Customer Phone</label>
                  <input className="form-input" value={formData.customer_phone || ''} onChange={e => setFormData({ ...formData, customer_phone: e.target.value || undefined })} disabled={!!editItem} />
                </div>
                <div className="form-group">
                  <label className="form-label">Plan Type <span>*</span></label>
                  <select className="form-select" required value={formData.plan_type} onChange={e => setFormData({ ...formData, plan_type: e.target.value as SubscriptionCreate['plan_type'] })}>
                    {PLAN_TYPE_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                {formData.plan_type === 'corporate_pass' && (
                  <div className="form-group">
                    <label className="form-label">Corporate Name <span>*</span></label>
                    <input className="form-input" required value={formData.corporate_name || ''} onChange={e => setFormData({ ...formData, corporate_name: e.target.value })} disabled={!!editItem} />
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Cluster</label>
                  <select className="form-select" value={formData.cluster_id || ''} onChange={e => setFormData({ ...formData, cluster_id: e.target.value || undefined })} disabled={!!editItem}>
                    <option value="">None</option>
                    {clusters.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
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