import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import {
  list_performance_tests,
  create_performance_test,
  update_performance_test,
  delete_performance_test
} from '../api-client';
import type {
  PerformanceTestResponse,
  PerformanceTestCreate,
  PerformanceTestUpdate,
  PerformanceTestListParams
} from '../types';
import { PERFORMANCE_TEST_STATUS_OPTIONS } from '../types';

export default function PerformanceTestsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<PerformanceTestResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<PerformanceTestListParams>({});
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editItem, setEditItem] = useState<PerformanceTestResponse | null>(null);
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [createForm, setCreateForm] = useState<PerformanceTestCreate>({
    name: '',
    description: '',
    concurrent_users: 100,
    duration_seconds: 60,
    target_latency_ms: 210,
    target_throughput_rps: 650
  });
  const [editForm, setEditForm] = useState<PerformanceTestUpdate>({});

  const loadData = async (params: PerformanceTestListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_performance_tests(params);
      setItems(data.items);
      setTotalPages(data.total_pages);
      setCurrentPage(data.page);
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
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };

  const handleTargetMetChange = (value: string) => {
    let targetMet: boolean | undefined;
    if (value === 'met') targetMet = true;
    else if (value === 'not_met') targetMet = false;
    setFilters(prev => ({ ...prev, target_met: targetMet, page: 1 }));
  };

  const handleCreate = async () => {
    setPendingAction('create');
    try {
      await create_performance_test(createForm);
      setToast({ message: 'Performance test created', type: 'success' });
      setShowCreateModal(false);
      setCreateForm({ name: '', description: '', concurrent_users: 100, duration_seconds: 60, target_latency_ms: 210, target_throughput_rps: 650 });
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setPendingAction(null);
    }
  };

  const handleEdit = async () => {
    if (!editItem) return;
    setPendingAction('edit');
    try {
      await update_performance_test(editItem.id, editForm);
      setToast({ message: 'Performance test updated', type: 'success' });
      setShowEditModal(false);
      setEditItem(null);
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setPendingAction(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this performance test?')) return;
    setPendingAction(id);
    try {
      await delete_performance_test(id);
      setToast({ message: 'Performance test deleted', type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setPendingAction(null);
    }
  };

  const openEditModal = (item: PerformanceTestResponse) => {
    setEditItem(item);
    setEditForm({
      name: item.name,
      description: item.description,
      concurrent_users: item.concurrent_users,
      duration_seconds: item.duration_seconds,
      target_latency_ms: item.target_latency_ms,
      target_throughput_rps: item.target_throughput_rps
    });
    setShowEditModal(true);
  };

  const renderTargetMet = (val: boolean | null) => {
    if (val === true) return <span className="target-met">✓</span>;
    if (val === false) return <span className="target-not-met">✗</span>;
    return <span className="target-unknown">—</span>;
  };

  const columns: Column<PerformanceTestResponse>[] = [
    { key: 'test_number', header: 'Test #' },
    { key: 'name', header: 'Name' },
    { key: 'concurrent_users', header: 'Users' },
    { key: 'p99_latency_ms', header: 'P99 (ms)', render: (v) => v !== null ? Number(v).toFixed(0) : '-' },
    { key: 'throughput_rps', header: 'RPS', render: (v) => v !== null ? Number(v).toFixed(0) : '-' },
    { key: 'latency_target_met', header: 'Latency OK', render: (v) => renderTargetMet(v as boolean | null) },
    { key: 'throughput_target_met', header: 'RPS OK', render: (v) => renderTargetMet(v as boolean | null) },
    { key: 'status', header: 'Status', render: (v) => <span className={`status-pill status-${v}`}>{String(v)}</span> },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-icon" onClick={() => navigate(`/performance-tests/${row.id}`)} title="View">👁</button>
          <button className="btn btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="btn btn-icon" onClick={() => handleDelete(row.id)} disabled={pendingAction === row.id} title="Delete">🗑</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Performance Tests</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Performance Test</button>
      </div>

      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search..." onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as PerformanceTestListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {PERFORMANCE_TEST_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.target_met === true ? 'met' : filters.target_met === false ? 'not_met' : ''} onChange={(e) => handleTargetMetChange(e.target.value)}>
          <option value="">All Targets</option>
          <option value="met">Targets Met</option>
          <option value="not_met">Targets Not Met</option>
        </select>
      </div>

      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : error ? (
          <div className="empty-state">Error: {error}</div>
        ) : (
          <>
            <DataTable data={items} columns={columns} keyField="id" />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="btn btn-sm btn-secondary" disabled={currentPage === 1} onClick={() => setFilters(prev => ({ ...prev, page: currentPage - 1 }))}>Previous</button>
                <span className="page-info">Page {currentPage} of {totalPages}</span>
                <button className="btn btn-sm btn-secondary" disabled={currentPage === totalPages} onClick={() => setFilters(prev => ({ ...prev, page: currentPage + 1 }))}>Next</button>
              </div>
            )}
          </>
        )}
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Performance Test</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input type="text" className="form-input" value={createForm.name} onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description || ''} onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Concurrent Users</label>
                <input type="number" className="form-input" value={createForm.concurrent_users} onChange={(e) => setCreateForm(prev => ({ ...prev, concurrent_users: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Duration (seconds)</label>
                <input type="number" className="form-input" value={createForm.duration_seconds} onChange={(e) => setCreateForm(prev => ({ ...prev, duration_seconds: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Latency (ms)</label>
                <input type="number" className="form-input" value={createForm.target_latency_ms ?? ''} onChange={(e) => setCreateForm(prev => ({ ...prev, target_latency_ms: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Throughput (RPS)</label>
                <input type="number" className="form-input" value={createForm.target_throughput_rps ?? ''} onChange={(e) => setCreateForm(prev => ({ ...prev, target_throughput_rps: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!createForm.name || pendingAction === 'create'}>{pendingAction === 'create' ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && editItem && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Performance Test</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input type="text" className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Concurrent Users</label>
                <input type="number" className="form-input" value={editForm.concurrent_users ?? ''} onChange={(e) => setEditForm(prev => ({ ...prev, concurrent_users: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Duration (seconds)</label>
                <input type="number" className="form-input" value={editForm.duration_seconds ?? ''} onChange={(e) => setEditForm(prev => ({ ...prev, duration_seconds: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Latency (ms)</label>
                <input type="number" className="form-input" value={editForm.target_latency_ms ?? ''} onChange={(e) => setEditForm(prev => ({ ...prev, target_latency_ms: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Throughput (RPS)</label>
                <input type="number" className="form-input" value={editForm.target_throughput_rps ?? ''} onChange={(e) => setEditForm(prev => ({ ...prev, target_throughput_rps: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={pendingAction === 'edit'}>{pendingAction === 'edit' ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}