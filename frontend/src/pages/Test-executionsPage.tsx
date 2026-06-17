import { useState, useEffect } from 'react';
import { list_test_executions, list_migrations, create_test_execution, update_test_execution, delete_test_execution } from '../api-client';
import type { TestExecutionResponse, TestExecutionCreate, TestExecutionUpdate, TestExecutionListParams, MigrationResponse, TestType, TestExecutionStatus } from '../types';
import { TEST_TYPE_OPTIONS, TEST_EXECUTION_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
function getTestStatusPill(status: TestExecutionStatus) {
  const colors: Record<TestExecutionStatus, string> = {
    pending: 'pill-gray',
    running: 'pill-blue',
    passed: 'pill-green',
    failed: 'pill-red',
    blocked: 'pill-orange',
  };
  return <span className={`pill ${colors[status]}`}>{status}</span>;
}
export default function TestExecutionsPage() {
  const [items, setItems] = useState<TestExecutionResponse[]>([]);
  const [migrations, setMigrations] = useState<MigrationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestExecutionListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<TestExecutionResponse | null>(null);
  const [createForm, setCreateForm] = useState<TestExecutionCreate>({ migration_id: '', test_type: 'unit', name: '' });
  const [editForm, setEditForm] = useState<TestExecutionUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const loadMigrations = async () => {
    try {
      const res = await list_migrations({ page_size: 100 });
      setMigrations(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  const loadData = async (params: TestExecutionListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_test_executions(params);
      setItems(res.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadMigrations();
  }, []);
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      const newItem = await create_test_execution(createForm);
      setItems((prev) => [newItem, ...prev]);
      setShowCreateModal(false);
      setCreateForm({ migration_id: '', test_type: 'unit', name: '' });
      setToast('Test execution created successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!selectedItem) return;
    setSubmitting(true);
    try {
      const updated = await update_test_execution(selectedItem.id, editForm);
      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
      setShowEditModal(false);
      setSelectedItem(null);
      setToast('Test execution updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (item: TestExecutionResponse) => {
    if (!window.confirm(`Delete test "${item.name}"?`)) return;
    try {
      await delete_test_execution(item.id);
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      setToast('Test execution deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEditModal = (item: TestExecutionResponse) => {
    setSelectedItem(item);
    setEditForm({
      name: item.name,
      description: item.description || '',
      status: item.status,
      test_script: item.test_script || '',
      expected_result: item.expected_result || '',
      actual_result: item.actual_result || '',
    });
    setShowEditModal(true);
  };
  const columns: Column<TestExecutionResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'test_type', header: 'Type', render: (val) => <span className="pill pill-gray">{val as string}</span> },
    { key: 'status', header: 'Status', render: (val) => getTestStatusPill(val as TestExecutionStatus) },
    { key: 'expected_result', header: 'Expected', render: (val) => (val as string)?.substring(0, 30) || '-' },
    { key: 'actual_result', header: 'Actual', render: (val) => (val as string)?.substring(0, 30) || '-' },
    { key: 'executed_at', header: 'Executed', render: (val) => val ? new Date(val as string).toLocaleString() : '-' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-icon btn-sm" onClick={() => openEditModal(row)}>✏️</button>
          <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row)}>🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Executions</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Test</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Migration</label>
          <select className="select" value={filters.migration_id || ''} onChange={(e) => setFilters({ ...filters, migration_id: e.target.value || undefined })}>
            <option value="">All</option>
            {migrations.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Test Type</label>
          <select className="select" value={filters.test_type || ''} onChange={(e) => setFilters({ ...filters, test_type: e.target.value || undefined })}>
            <option value="">All</option>
            {TEST_TYPE_OPTIONS.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined })}>
            <option value="">All</option>
            {TEST_EXECUTION_STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : error ? (
          <div className="card-body"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>
        ) : (
          <DataTable data={items} columns={columns} />
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Test Execution</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Migration <span className="required">*</span></label>
                <select className="form-select" value={createForm.migration_id} onChange={(e) => setCreateForm({ ...createForm, migration_id: e.target.value })}>
                  <option value="">Select migration</option>
                  {migrations.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Test Type <span className="required">*</span></label>
                <select className="form-select" value={createForm.test_type} onChange={(e) => setCreateForm({ ...createForm, test_type: e.target.value as TestType })}>
                  {TEST_TYPE_OPTIONS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description || ''} onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Test Script</label>
                <textarea className="form-textarea" value={createForm.test_script || ''} onChange={(e) => setCreateForm({ ...createForm, test_script: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Expected Result</label>
                <input className="form-input" value={createForm.expected_result || ''} onChange={(e) => setCreateForm({ ...createForm, expected_result: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !createForm.migration_id || !createForm.name}>
                {submitting ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && selectedItem && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Test Execution</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as TestExecutionStatus })}>
                  {TEST_EXECUTION_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Test Script</label>
                <textarea className="form-textarea" value={editForm.test_script || ''} onChange={(e) => setEditForm({ ...editForm, test_script: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Expected Result</label>
                <input className="form-input" value={editForm.expected_result || ''} onChange={(e) => setEditForm({ ...editForm, expected_result: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Result</label>
                <input className="form-input" value={editForm.actual_result || ''} onChange={(e) => setEditForm({ ...editForm, actual_result: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}