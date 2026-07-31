import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_work_orders, create_work_order, update_work_order, delete_work_order, start_work_order } from '../api-client';
import type { WorkOrderResponse, WorkOrderCreate, WorkOrderUpdate, WorkOrderListParams } from '../types';
import { WORK_ORDER_STATUS_OPTIONS } from '../types';

export default function WorkOrdersPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<WorkOrderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<WorkOrderListParams>({
    status: searchParams.get('status') || '',
    priority: undefined,
    line_id: '',
    search: ''
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showStartModal, setShowStartModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<WorkOrderResponse | null>(null);
  const [createForm, setCreateForm] = useState<WorkOrderCreate>({
    wo_number: '', part_number: '', part_description: '', quantity_ordered: 1, priority: 3,
    scheduled_start: '', scheduled_end: '', line_id: '', bom_revision: '', routing: ''
  });
  const [editForm, setEditForm] = useState<WorkOrderUpdate>({});
  const [startForm, setStartForm] = useState({ operator_id: '' });
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: WorkOrderListParams = filters) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_work_orders(params);
      setItems(res.items);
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

  const handleFilterChange = (key: keyof WorkOrderListParams, value: string) => {
    if (key === 'search' || key === 'line_id') {
      if (debounceTimer) clearTimeout(debounceTimer);
      const timer = setTimeout(() => {
        setFilters(prev => ({ ...prev, [key]: value }));
      }, 300);
      setDebounceTimer(timer);
    } else if (key === 'priority') {
      setFilters(prev => ({ ...prev, priority: value ? Number(value) : undefined }));
    } else {
      setFilters(prev => ({ ...prev, [key]: value }));
    }
  };

  const handleCreate = async () => {
    try {
      await create_work_order(createForm);
      setShowCreateModal(false);
      setCreateForm({ wo_number: '', part_number: '', part_description: '', quantity_ordered: 1, priority: 3, scheduled_start: '', scheduled_end: '', line_id: '', bom_revision: '', routing: '' });
      setToast('Work order created');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEdit = async () => {
    if (!selectedItem) return;
    try {
      await update_work_order(selectedItem.id, editForm);
      setShowEditModal(false);
      setToast('Work order updated');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (item: WorkOrderResponse) => {
    if (!window.confirm(`Delete work order ${item.wo_number}?`)) return;
    try {
      await delete_work_order(item.id);
      setToast('Work order deleted');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStart = async () => {
    if (!selectedItem) return;
    try {
      await start_work_order(selectedItem.id, startForm.operator_id);
      setShowStartModal(false);
      setStartForm({ operator_id: '' });
      setToast('Work order started');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEditModal = (item: WorkOrderResponse) => {
    setSelectedItem(item);
    setEditForm({
      part_description: item.part_description,
      quantity_ordered: item.quantity_ordered,
      priority: item.priority,
      scheduled_start: item.scheduled_start,
      scheduled_end: item.scheduled_end
    });
    setShowEditModal(true);
  };

  const openStartModal = (item: WorkOrderResponse) => {
    setSelectedItem(item);
    setShowStartModal(true);
  };

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'Queued': return 'pill-gray';
      case 'Active': return 'pill-blue';
      case 'On Hold': return 'pill-yellow';
      case 'Complete': return 'pill-green';
      case 'Cancelled': return 'pill-red';
      default: return 'pill-gray';
    }
  };

  const getPriorityClass = (p: number) => `badge-${p}`;

  const getProgressClass = (p: number) => {
    if (p <= 50) return 'red';
    if (p <= 80) return 'yellow';
    return 'green';
  };

  const columns: Column<WorkOrderResponse>[] = [
    { key: 'wo_number', header: 'WO Number' },
    { key: 'part_number', header: 'Part Number' },
    { key: 'part_description', header: 'Description', render: (v) => <span>{String(v || '-')}</span> },
    { key: 'quantity_ordered', header: 'Qty Ordered' },
    { key: 'quantity_produced', header: 'Qty Produced' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${getStatusClass(String(v))}`}>{String(v)}</span> },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`badge ${getPriorityClass(Number(v))}`}>{String(v)}</span> },
    { key: 'progress_percent', header: 'Progress', render: (v) => (
      <div style={{ width: 80 }}>
        <div className="progress-bar"><div className={`progress-fill ${getProgressClass(Number(v))}`} style={{ width: `${v}%` }} /></div>
        <span style={{ fontSize: 11 }}>{Number(v).toFixed(0)}%</span>
      </div>
    )},
    { key: 'scheduled_start', header: 'Scheduled Start', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'line_id', header: 'Line' }
  ];

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <span className="card-title">Work Orders</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="icon-btn" onClick={() => loadData()} title="Refresh">
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M4 4v5h5M20 20v-5h-5"/><path d="M20.49 9A9 9 0 005.64 5.64L4 4m16 16l-1.64-1.64A9 9 0 019 20.49"/></svg>
            </button>
            <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Work Order</button>
          </div>
        </div>
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input placeholder="Search..." onChange={(e) => handleFilterChange('search', e.target.value)} />
            </div>
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
                <option value="">All</option>
                {WORK_ORDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Priority</label>
              <select value={filters.priority ?? ''} onChange={(e) => handleFilterChange('priority', e.target.value)}>
                <option value="">All</option>
                {[1,2,3,4,5].map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Line ID</label>
              <input placeholder="Line ID..." onChange={(e) => handleFilterChange('line_id', e.target.value)} />
            </div>
          </div>
          {loading ? <div className="loading">Loading...</div> : error ? <div className="error">{error}</div> : (
            <DataTable<WorkOrderResponse>
              data={items}
              columns={columns}
              emptyMessage="No work orders found"
              actions={(row) => (
                <>
                  <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/work-orders/${row.id}`)}>View</button>
                  {row.status === 'Queued' && <button className="btn btn-sm btn-success" onClick={() => openStartModal(row)}>Start</button>}
                  <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">
                    <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                  </button>
                  <button className="icon-btn" onClick={() => handleDelete(row)} title="Delete">
                    <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
                  </button>
                </>
              )}
            />
          )}
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">New Work Order</span>
              <button className="icon-btn" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">WO Number</label>
                  <input className="form-input" value={createForm.wo_number} onChange={(e) => setCreateForm({ ...createForm, wo_number: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Part Number</label>
                  <input className="form-input" value={createForm.part_number} onChange={(e) => setCreateForm({ ...createForm, part_number: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Part Description</label>
                <input className="form-input" value={createForm.part_description} onChange={(e) => setCreateForm({ ...createForm, part_description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Quantity</label>
                  <input className="form-input" type="number" min="1" value={createForm.quantity_ordered} onChange={(e) => setCreateForm({ ...createForm, quantity_ordered: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Priority</label>
                  <select className="form-input" value={createForm.priority} onChange={(e) => setCreateForm({ ...createForm, priority: Number(e.target.value) })}>
                    {[1,2,3,4,5].map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Scheduled Start</label>
                  <input className="form-input" type="datetime-local" value={createForm.scheduled_start?.slice(0, 16)} onChange={(e) => setCreateForm({ ...createForm, scheduled_start: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Scheduled End</label>
                  <input className="form-input" type="datetime-local" value={createForm.scheduled_end?.slice(0, 16)} onChange={(e) => setCreateForm({ ...createForm, scheduled_end: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Line ID</label>
                  <input className="form-input" value={createForm.line_id} onChange={(e) => setCreateForm({ ...createForm, line_id: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">BOM Revision</label>
                  <input className="form-input" value={createForm.bom_revision} onChange={(e) => setCreateForm({ ...createForm, bom_revision: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Routing</label>
                <input className="form-input" value={createForm.routing} onChange={(e) => setCreateForm({ ...createForm, routing: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Create</button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && selectedItem && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Work Order</span>
              <button className="icon-btn" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Part Description</label>
                <input className="form-input" value={editForm.part_description || ''} onChange={(e) => setEditForm({ ...editForm, part_description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Quantity</label>
                  <input className="form-input" type="number" min="1" value={editForm.quantity_ordered || ''} onChange={(e) => setEditForm({ ...editForm, quantity_ordered: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-input" value={editForm.priority || ''} onChange={(e) => setEditForm({ ...editForm, priority: Number(e.target.value) })}>
                    {[1,2,3,4,5].map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Scheduled Start</label>
                  <input className="form-input" type="datetime-local" value={editForm.scheduled_start?.slice(0, 16) || ''} onChange={(e) => setEditForm({ ...editForm, scheduled_start: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Scheduled End</label>
                  <input className="form-input" type="datetime-local" value={editForm.scheduled_end?.slice(0, 16) || ''} onChange={(e) => setEditForm({ ...editForm, scheduled_end: e.target.value })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save</button>
            </div>
          </div>
        </div>
      )}

      {showStartModal && selectedItem && (
        <div className="modal-overlay" onClick={() => setShowStartModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Start Work Order</span>
              <button className="icon-btn" onClick={() => setShowStartModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Operator ID</label>
                <input className="form-input" value={startForm.operator_id} onChange={(e) => setStartForm({ operator_id: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowStartModal(false)}>Cancel</button>
              <button className="btn btn-success" onClick={handleStart}>Start</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}