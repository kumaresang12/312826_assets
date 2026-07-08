import { useState, useEffect } from 'react';
import DataTable, { type Column } from '../components/DataTable';
import { 
  get_validation_tests, 
  get_services, 
  create_validation_test, 
  update_validation_test, 
  delete_validation_test,
  execute_validation_test
} from '../api-client';
import type { 
  ValidationTestResponse, 
  ValidationTestRequest, 
  ValidationTestListParams,
  ServiceResponse
} from '../types';
import { TEST_TYPE_OPTIONS, TEST_STATUS_OPTIONS } from '../types';

function ValidationTestsPage() {
  const [tests, setTests] = useState<ValidationTestResponse[]>([]);
  const [services, setServices] = useState<ServiceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ValidationTestListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingTest, setEditingTest] = useState<ValidationTestResponse | null>(null);
  const [createForm, setCreateForm] = useState<ValidationTestRequest>({
    service_id: '',
    test_type: 'authentication',
    name: '',
    description: '',
    test_configuration: {}
  });
  const [editForm, setEditForm] = useState<ValidationTestRequest | null>(null);
  const [executingTests, setExecutingTests] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<string | null>(null);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    filters: true,
    testTypes: false,
    results: false
  });

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    loadTests();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadInitialData = async () => {
    try {
      const [testsResponse, servicesResponse] = await Promise.all([
        get_validation_tests(),
        get_services()
      ]);
      setTests(testsResponse.results);
      setServices(servicesResponse.results);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadTests = async () => {
    try {
      const response = await get_validation_tests(filters);
      setTests(response.results);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newTest = await create_validation_test(createForm);
      setTests(prev => [newTest, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        service_id: '',
        test_type: 'authentication',
        name: '',
        description: '',
        test_configuration: {}
      });
      setToast('Test created successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTest || !editForm) return;
    
    try {
      const updatedTest = await update_validation_test(editingTest.id, editForm);
      setTests(prev => prev.map(t => t.id === updatedTest.id ? updatedTest : t));
      setShowEditModal(false);
      setEditingTest(null);
      setEditForm(null);
      setToast('Test updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this test?')) return;
    
    try {
      await delete_validation_test(id);
      setTests(prev => prev.filter(t => t.id !== id));
      setToast('Test deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleExecute = async (id: string) => {
    setExecutingTests(prev => new Set([...prev, id]));
    try {
      const updatedTest = await execute_validation_test(id);
      setTests(prev => prev.map(t => t.id === id ? updatedTest : t));
      setToast('Test execution started');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setExecutingTests(prev => {
        const newSet = new Set(prev);
        newSet.delete(id);
        return newSet;
      });
    }
  };

  const openEditModal = (test: ValidationTestResponse) => {
    setEditingTest(test);
    setEditForm({
      service_id: test.service_id,
      test_type: test.test_type,
      name: test.name,
      description: test.description || '',
      test_configuration: test.test_configuration || {}
    });
    setShowEditModal(true);
  };

  const getServiceName = (serviceId: string) => {
    const service = services.find(s => s.id === serviceId);
    return service ? service.name : 'Unknown Service';
  };

  const toggleSection = (section: string) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const handleTestTypeFilter = (type: string, checked: boolean) => {
    setFilters(prev => {
      const currentTypes = prev.test_type || [];
      if (checked) {
        return { ...prev, test_type: [...currentTypes, type] };
      } else {
        return { ...prev, test_type: currentTypes.filter(t => t !== type) };
      }
    });
  };

  const columns: Column<ValidationTestResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'test_type',
      header: 'Type',
      render: (value) => <span className={`badge badge-${value}`}>{String(value)}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`badge badge-${value}`}>{String(value)}</span>
    },
    {
      key: 'service_id',
      header: 'Service',
      render: (value) => getServiceName(String(value))
    },
    {
      key: 'execution_time_ms',
      header: 'Duration',
      render: (value) => value ? `${value}ms` : '-'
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
          <button 
            className="btn btn-sm btn-primary"
            onClick={() => handleExecute(row.id)}
            disabled={executingTests.has(row.id) || row.status === 'running'}
          >
            {executingTests.has(row.id) ? 'Running...' : 'Execute'}
          </button>
          <button 
            className="btn btn-sm btn-secondary"
            onClick={() => openEditModal(row)}
          >
            Edit
          </button>
          <button 
            className="btn btn-sm btn-danger"
            onClick={() => handleDelete(row.id)}
          >
            Delete
          </button>
        </div>
      )
    }
  ];

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Validation Tests</h1>
        <p className="page-description">Manage authentication and compatibility tests</p>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <div className="card">
        <div 
          className="collapsible-header"
          onClick={() => toggleSection('filters')}
        >
          <span>Filters</span>
          <span>{openSections.filters ? '−' : '+'}</span>
        </div>
        {openSections.filters && (
          <div className="collapsible-content">
            <div className="filters">
              <div className="filter-group">
                <label className="filter-label">Service</label>
                <select 
                  className="select"
                  value={filters.service_id || ''}
                  onChange={(e) => setFilters(prev => ({ 
                    ...prev, 
                    service_id: e.target.value || undefined 
                  }))}
                >
                  <option value="">All Services</option>
                  {services.map(service => (
                    <option key={service.id} value={service.id}>
                      {service.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="filter-group">
                <label className="filter-label">Status</label>
                <select 
                  className="select"
                  value={filters.status || ''}
                  onChange={(e) => setFilters(prev => ({ 
                    ...prev, 
                    status: e.target.value as any || undefined 
                  }))}
                >
                  <option value="">All</option>
                  {TEST_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>

              <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
                + Add Test
              </button>

              <button className="btn btn-secondary" onClick={() => loadTests()}>
                Refresh
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <div 
          className="collapsible-header"
          onClick={() => toggleSection('testTypes')}
        >
          <span>Test Types</span>
          <span>{openSections.testTypes ? '−' : '+'}</span>
        </div>
        {openSections.testTypes && (
          <div className="collapsible-content">
            <div className="checkbox-group">
              {TEST_TYPE_OPTIONS.map(type => (
                <div key={type} className="checkbox-item">
                  <input
                    type="checkbox"
                    id={type}
                    className="checkbox"
                    checked={filters.test_type?.includes(type) || false}
                    onChange={(e) => handleTestTypeFilter(type, e.target.checked)}
                  />
                  <label htmlFor={type}>{type}</label>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <DataTable data={tests} columns={columns} />

      {showCreateModal && (
        <div className="modal" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Validation Test</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label className="form-label">Service *</label>
                <select
                  className="form-select"
                  required
                  value={createForm.service_id}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, service_id: e.target.value }))}
                >
                  <option value="">Select Service</option>
                  {services.map(service => (
                    <option key={service.id} value={service.id}>
                      {service.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Test Type *</label>
                <select
                  className="form-select"
                  required
                  value={createForm.test_type}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, test_type: e.target.value as any }))}
                >
                  {TEST_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={createForm.name}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={createForm.description}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal" onClick={() => setShowEditModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Validation Test</h2>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">Service *</label>
                <select
                  className="form-select"
                  required
                  value={editForm.service_id}
                  onChange={(e) => setEditForm(prev => prev ? { ...prev, service_id: e.target.value } : null)}
                >
                  {services.map(service => (
                    <option key={service.id} value={service.id}>
                      {service.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Test Type *</label>
                <select
                  className="form-select"
                  required
                  value={editForm.test_type}
                  onChange={(e) => setEditForm(prev => prev ? { ...prev, test_type: e.target.value as any } : null)}
                >
                  {TEST_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm(prev => prev ? { ...prev, name: e.target.value } : null)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={editForm.description}
                  onChange={(e) => setEditForm(prev => prev ? { ...prev, description: e.target.value } : null)}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update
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

export default ValidationTestsPage;