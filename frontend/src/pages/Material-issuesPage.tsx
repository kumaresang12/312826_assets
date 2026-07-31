import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_material_issues, create_material_issue, update_material_issue, delete_material_issue, resolve_material_issue, list_work_orders } from '../api-client';
import type { MaterialIssueResponse, MaterialIssueCreate, MaterialIssueUpdate, MaterialIssueListParams, WorkOrderResponse } from '../types';
import { MATERIAL_ISSUE_STATUS_OPTIONS, ISSUE_TYPE_OPTIONS } from '../types';

export default function MaterialIssuesPage() {
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<MaterialIssueResponse[]>([]);
  const [workOrders, setWorkOrders] = useState<WorkOrderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<MaterialIssueListParams>({
    status: searchParams.get('status') || '',
    issue_type: '',
    station_id: '',
    search: ''
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MaterialIssueResponse | null>(null);
  const [createForm, setCreateForm] = useState<MaterialIssueCreate>({ work_order_id: '', part_number: '', station_id: '', reported_by: '', issue_type: 'Shortage', notes: '' });
  const [editForm, setEditForm] = useState<MaterialIssueUpdate>({});
  const [resolveForm, setResolveForm] = useState({ resolved_by: '', resolution_notes: '' });
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: MaterialIssueListParams = filters) => {
    setLoading(true);
    setError(null);
    try {
      const [issuesRes, woRes] = await Promise.all([
        list_material_issues(params),
        list_work_orders({ status: 'Active' })
      ]);
      setItems(issuesRes.items);
      setWorkOrders(woRes.items);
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

  const handleFilterChange = (key: keyof MaterialIssueListParams, value: string) => {
    if (key === 'search' || key === 'station_id') {
      if (debounceTimer) clearTimeout(debounceTimer);
      const timer = setTimeout(() => {
        setFilters(prev => ({ ...prev, [key]: value }));
      }, 300);
      setDebounceTimer(timer);
    } else {
      setFilters(prev => ({ ...prev, [key]: value }));
    }
  };

  const handleCreate = async () => {
    try {
      await create_material_issue(createForm);
      setShowCreateModal(false);
      setCreateForm({ work_order_id: '', part_number: '', station_id: '', reported_by: '', issue_type: 'Shortage', notes: '' });
      setToast('Material issue reported');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEdit = async () => {
    if (!selectedItem) return;
    try {
      await update_material_issue(selectedItem.id, editForm);
      setShowEditModal(false);
      setToast('Material issue updated');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (item: MaterialIssueResponse) => {
    if (!window.confirm('Delete this material issue?')) return;
    try {
      await delete_material_issue(item.id);
      setToast('Material issue deleted');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleResolve = async () => {
    if (!selectedItem) return;
    try {
      await resolve_material_issue(selectedItem.id, resolveForm.resolved_by, resolveForm.resolution_notes);
      setShowResolveModal(false);
      setResolveForm({ resolved_by: '', resolution_notes: '' });
      setToast('Material issue resolved');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEditModal = (item: MaterialIssueResponse) => {
    setSelectedItem(item);
    setEditForm({ status: item.status, assigned_to: item.assigned_to || '', notes: item.notes });
    setShowEditModal(true);
  };

  const openResolveModal = (item: MaterialIssueResponse) => {
    setSelectedItem(item);
    setShowResolveModal(true);
  };

  const getStatusClass = (s: string) => {
    switch (s) {
      case 'Open': return 'pill-red';
      case 'Assigned': return 'pill-yellow';
      case 'Resolved': return 'pill-green';
      case 'Cancelled': return 'pill-gray';
      default: return 'pill-gray';
    }
  };

  const getIssueTypeClass = (t: string) => {
    switch (t) {
      case 'Shortage': return 'pill-red';
      case 'Defect': return 'pill-orange';
      case 'Wrong Part': return 'pill-purple';
      default: return 'pill-gray';
    }
  };

  const columns: Column<MaterialIssueResponse>[] = [
    { key: 'wo_number', header: 'WO Number' },
    { key: 'part_number', header: 'Part Number' },
    { key: 'station_id', header: 'Station' },
    { key: 'reported_by', header: 'Reported By' },
    { key: 'reported_time', header: 'Reported', render: (v) => new Date(String(v)).toLocaleString() },
    { key: 'issue_type', header: 'Type', render: (v) => <span className={`pill ${getIssueTypeClass(String(v))}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${getStatusClass(String(v))}`}>{String(v)}</span> },
    { key: 'assigned_to', header: 'Assigned To', render: (v) => String(v || '-') },
    { key: 'age_hours', header: 'Age (hrs)', render: (v) => Number(v).toFixed(1) }
  ];

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <span className="card-title">Material Issues</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="icon-btn" onClick={() => loadData()} title="Refresh">
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M4 4v5h5M20 20v-5h-5"/><path d="M20.49 9A9 9 0 005.64 5.64L4 4m16 16l-1.64-1.64A9 9 0 019 20.49"/></svg>
            </button>
            <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Report Issue</button>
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
                {MATERIAL_ISSUE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Issue Type</label>
              <select value={filters.issue_type || ''} onChange={(e) => handleFilterChange('issue_type', e.target.value)}>
                <option value="">All</option>
                {ISSUE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Station ID</label>
              <input placeholder="Station..." onChange={(e) => handleFilterChange('station_id', e.target.value)} />
            </div>
          </div>
          {loading ? <div className="loading">Loading...</div> : error ? <div className="error">{error}</div> : (
            <DataTable<MaterialIssueResponse>
              data={items}
              columns={columns}
              emptyMessage="No material issues"
              actions={(row) => (
                <>
                  {(row.status === 'Open' || row.status === 'Assigned') && (
                    <button className="btn btn-sm btn-success" onClick={() => openResolveModal(row)}>Resolve</button>
                  )}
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
              <span className="modal-title">Report Material Issue</span>
              <button className="icon-btn" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Work Order</label>
                <select className="form-input" value={createForm.work_order_id} onChange={(e) => setCreateForm({ ...createForm, work_order_id: e.target.value })}>
                  <option value="">Select...</option>
                  {workOrders.map(wo => <option key={wo.id} value={wo.id}>{wo.wo_number}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Part Number</label>
                  <input className="form-input" value={createForm.part_number} onChange={(e) => setCreateForm({ ...createForm, part_number: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Station ID</label>
                  <input className="form-input" value={createForm.station_id} onChange={(e) => setCreateForm({ ...createForm, station_id: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Reported By</label>
                  <input className="form-input" value={createForm.reported_by} onChange={(e) => setCreateForm({ ...createForm, reported_by: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Issue Type</label>
                  <select className="form-input" value={createForm.issue_type} onChange={(e) => setCreateForm({ ...createForm, issue_type: e.target.value as typeof ISSUE_TYPE_OPTIONS[number] })}>
                    {ISSUE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-input" value={createForm.notes} onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Report</button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && selectedItem && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Material Issue</span>
              <button className="icon-btn" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-input" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as typeof MATERIAL_ISSUE_STATUS_OPTIONS[number] })}>
                    {MATERIAL_ISSUE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assigned To</label>
                  <input className="form-input" value={editForm.assigned_to || ''} onChange={(e) => setEditForm({ ...editForm, assigned_to: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-input" value={editForm.notes || ''} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save</button>
            </div>
          </div>
        </div>
      )}

      {showResolveModal && selectedItem && (
        <div className="modal-overlay" onClick={() => setShowResolveModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Resolve Material Issue</span>
              <button className="icon-btn" onClick={() => setShowResolveModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Resolved By</label>
                <input className="form-input" value={resolveForm.resolved_by} onChange={(e) => setResolveForm({ ...resolveForm, resolved_by: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Resolution Notes</label>
                <textarea className="form-input" value={resolveForm.resolution_notes} onChange={(e) => setResolveForm({ ...resolveForm, resolution_notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowResolveModal(false)}>Cancel</button>
              <button className="btn btn-success" onClick={handleResolve}>Resolve</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}