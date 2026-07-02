import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import DataTable, { type Column } from '../components/DataTable'
import { get_tests, create_test, update_test, delete_test, run_test, get_components } from '../api-client'
import type { Test, TestRequest, TestListParams, Component } from '../types'
import { TEST_TYPE_OPTIONS, TEST_STATUS_OPTIONS } from '../types'

export default function TestsPage() {
  const [tests, setTests] = useState<Test[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingTest, setEditingTest] = useState<Test | null>(null);
  const [createForm, setCreateForm] = useState<TestRequest>({
    component_id: '',
    name: '',
    description: null,
    type: 'unit',
    test_class: null,
    test_method: null,
    expected_coverage: null,
    timeout_seconds: 300,
  });
  const [editForm, setEditForm] = useState<TestRequest | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [runningTest, setRunningTest] = useState<string | null>(null);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const params: TestListParams = {};
    if (searchParams.get('component_id')) params.component_id = searchParams.get('component_id')!;
    if (searchParams.get('status')) params.status = searchParams.get('status') as any;
    const types = searchParams.getAll('type') as any[];
    if (types.length > 0) params.type = types;
    setFilters(params);
  }, [searchParams]);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [testsResponse, componentsResponse] = await Promise.all([
          get_tests(filters),
          get_components({ page_size: 1000 }),
        ]);
        setTests(testsResponse.data);
        setComponents(componentsResponse.data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof TestListParams, value: any) => {
    if (key === 'type') {
      setFilters(prev => ({ ...prev, [key]: value }));
    } else {
      setFilters(prev => ({ ...prev, [key]: value === '' ? undefined : value }));
    }
  };

  const handleTypeFilterChange = (type: string, checked: boolean) => {
    const currentTypes = filters.type || [];
    const newTypes = checked 
      ? [...currentTypes, type]
      : currentTypes.filter(t => t !== type);
    handleFilterChange('type', newTypes.length > 0 ? newTypes : undefined);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newTest = await create_test(createForm);
      setTests(prev => [newTest, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        component_id: '',
        name: '',
        description: null,
        type: 'unit',
        test_class: null,
        test_method: null,
        expected_coverage: null,
        timeout_seconds: 300,
      });
      setToast('Test created successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTest || !editForm) return;
    try {
      const updatedTest = await update_test(editingTest.id, editForm);
      setTests(prev => prev.map(t => t.id === updatedTest.id ? updatedTest : t));
      setShowEditModal(false);
      setEditingTest(null);
      setEditForm(null);
      setToast('Test updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (test: Test) => {
    if (!window.confirm(`Delete test "${test.name}"?`)) return;
    try {
      await delete_test(test.id);
      setTests(prev => prev.filter(t => t.id !== test.id));
      setToast('Test deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleRunTest = async (testId: string) => {
    setRunningTest(testId);
    try {
      const updatedTest = await run_test(testId);
      setTests(prev => prev.map(t => t.id === updatedTest.id ? updatedTest : t));
      setToast('Test execution started');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setRunningTest(null);
    }
  };

  const openEditModal = (test: Test) => {
    setEditingTest(test);
    setEditForm({
      component_id: test.component_id,
      name: test.name,
      description: test.description,
      type: test.type,
      test_class: test.test_class,
      test_method: test.test_method,
      expected_coverage: test.expected_coverage,
      timeout_seconds: test.timeout_seconds,
    });
    setShowEditModal(true);
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'not_started': return 'badge-gray';
      case 'running': return 'badge-yellow';
      case 'passed': return 'badge-green';
      case 'failed': return 'badge-red';
      case 'skipped': return 'badge-blue';
      default: return 'badge-gray';
    }
  };

  const getComponentName = (componentId: string) => {
    const component = components.find(c => c.id === componentId);
    return component ? component.name : componentId;
  };

  const columns: Column<Test>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'component_id',
      header: 'Component',
      render: (value) => getComponentName(String(value))
    },
    {
      key: 'type',
      header: 'Type',
      render: (value) => <span className="badge badge-gray">{value}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`badge ${getStatusBadgeClass(String(value))}`}>{value}</span>
    },
    {
      key: 'expected_coverage',
      header: 'Expected Coverage',
      render: (value) => value ? `${value}%` : '-'
    },
    {
      key: 'actual_coverage',
      header: 'Actual Coverage',
      render: (value) => value ? (
        <div>
          <span>{value}%</span>
          <div className="progress-bar" style={{ marginTop: '0.25rem', width: '60px' }}>
            <div className="progress-fill" style={{ width: `${value}%` }} />
          </div>
        </div>
      ) : '-'
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/tests/${row.id}`)}>
            Details
          </button>
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
            Edit
          </button>
          <button 
            className="btn btn-sm btn-primary" 
            onClick={() => handleRunTest(row.id)}
            disabled={runningTest === row.id}
          >
            {runningTest === row.id ? 'Running...' : 'Run Test'}
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row)}>
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tests</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Test
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Component</label>
          <select className="select" value={filters.component_id || ''} onChange={(e) => handleFilterChange('component_id', e.target.value || undefined)}>
            <option value="">All Components</option>
            {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <div className="checkbox-group">
            {TEST_TYPE_OPTIONS.map(type => (
              <div key={type} className="checkbox-item">
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={(filters.type || []).includes(type)}
                  onChange={(e) => handleTypeFilterChange(type, e.target.checked)}
                />
                <label>{type}</label>
              </div>
            ))}
          </div>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value || undefined)}>
            <option value="">All Statuses</option>
            {TEST_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      <div className="card">
        <div className="card-content">
          {loading ? (
            <div className="loading">Loading tests...</div>
          ) : error ? (
            <div className="error">Error: {error}</div>
          ) : (
            <DataTable data={tests} columns={columns} />
          )}
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Test</h3>
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-content">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Component <span className="form-required">*</span></label>
                    <select
                      className="select"
                      required
                      value={createForm.component_id}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, component_id: e.target.value }))}
                    >
                      <option value="">Select Component</option>
                      {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Name <span className="form-required">*</span></label>
                    <input
                      type="text"
                      className="input"
                      required
                      value={createForm.name}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Type <span className="form-required">*</span></label>
                    <select
                      className="select"
                      required
                      value={createForm.type}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, type: e.target.value as any }))}
                    >
                      {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Timeout (seconds)</label>
                    <input
                      type="number"
                      className="input"
                      min="1"
                      max="3600"
                      value={createForm.timeout_seconds}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, timeout_seconds: Number(e.target.value) }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Test Class</label>
                    <input
                      type="text"
                      className="input"
                      value={createForm.test_class || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, test_class: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Test Method</label>
                    <input
                      type="text"
                      className="input"
                      value={createForm.test_method || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, test_method: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Expected Coverage (%)</label>
                    <input
                      type="number"
                      className="input"
                      min="0"
                      max="100"
                      step="0.1"
                      value={createForm.expected_coverage || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, expected_coverage: e.target.value ? Number(e.target.value) : null }))}
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Description</label>
                    <textarea
                      className="textarea"
                      value={createForm.description || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value || null }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Test
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Test</h3>
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-content">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Component <span className="form-required">*</span></label>
                    <select
                      className="select"
                      required
                      value={editForm.component_id}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, component_id: e.target.value } : null)}
                    >
                      <option value="">Select Component</option>
                      {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Name <span className="form-required">*</span></label>
                    <input
                      type="text"
                      className="input"
                      required
                      value={editForm.name}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, name: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Type <span className="form-required">*</span></label>
                    <select
                      className="select"
                      required
                      value={editForm.type}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, type: e.target.value as any } : null)}
                    >
                      {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Timeout (seconds)</label>
                    <input
                      type="number"
                      className="input"
                      min="1"
                      max="3600"
                      value={editForm.timeout_seconds}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, timeout_seconds: Number(e.target.value) } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Test Class</label>
                    <input
                      type="text"
                      className="input"
                      value={editForm.test_class || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, test_class: e.target.value || null } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Test Method</label>
                    <input
                      type="text"
                      className="input"
                      value={editForm.test_method || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, test_method: e.target.value || null } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Expected Coverage (%)</label>
                    <input
                      type="number"
                      className="input"
                      min="0"
                      max="100"
                      step="0.1"
                      value={editForm.expected_coverage || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, expected_coverage: e.target.value ? Number(e.target.value) : null } : null)}
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Description</label>
                    <textarea
                      className="textarea"
                      value={editForm.description || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, description: e.target.value || null } : null)}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Test
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}