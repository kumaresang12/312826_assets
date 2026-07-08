import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_test_results, get_services, create_test_result, update_test_result, delete_test_result, get_endpoints } from '../api-client'
import type { TestResult, TestResultCreate, TestResultListParams, Service, Endpoint, TestType, TestStatus } from '../types'
import { TEST_TYPE_OPTIONS, TEST_STATUS_OPTIONS } from '../types'

function TestResultsPage() {
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [endpoints, setEndpoints] = useState<Endpoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestResultListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingTest, setEditingTest] = useState<TestResult | null>(null);
  const [formData, setFormData] = useState<TestResultCreate>({
    service_id: '',
    endpoint_id: null,
    test_type: 'contract',
    test_name: null,
  });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [rerunning, setRerunning] = useState<string | null>(null);

  const loadTestResults = async (params: TestResultListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_test_results(params);
      setTestResults(response.results);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      try {
        const [testsResponse, servicesResponse, endpointsResponse] = await Promise.all([
          get_test_results(filters),
          get_services(),
          get_endpoints(),
        ]);
        setTestResults(testsResponse.results);
        setServices(servicesResponse.results);
        setEndpoints(endpointsResponse.results);
      } catch (err) {
        setError((err as Error).message);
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

  const handleFilterChange = (key: keyof TestResultListParams, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
  };

  const handleTestTypeFilter = (testType: TestType, checked: boolean) => {
    setFilters(prev => {
      const currentTypes = prev.test_type || [];
      if (checked) {
        return { ...prev, test_type: [...currentTypes, testType] };
      } else {
        return { ...prev, test_type: currentTypes.filter(t => t !== testType) };
      }
    });
  };

  const getServiceName = (serviceId: string) => {
    const service = services.find(s => s.id === serviceId);
    return service ? service.name : serviceId;
  };

  const getEndpointPath = (endpointId: string | null) => {
    if (!endpointId) return 'All endpoints';
    const endpoint = endpoints.find(e => e.id === endpointId);
    return endpoint ? `${endpoint.method} ${endpoint.path}` : endpointId;
  };

  const openCreateModal = () => {
    setEditingTest(null);
    setFormData({
      service_id: services.length > 0 ? services[0].id : '',
      endpoint_id: null,
      test_type: 'contract',
      test_name: null,
    });
    setShowModal(true);
  };

  const openEditModal = (test: TestResult) => {
    setEditingTest(test);
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingTest) {
        const updated = await update_test_result(editingTest.id, {
          status: editingTest.status,
          error_message: editingTest.error_message,
          execution_time_ms: editingTest.execution_time_ms,
          baseline_time_ms: editingTest.baseline_time_ms,
        });
        setTestResults(prev => prev.map(t => t.id === updated.id ? updated : t));
        setToast('Test result updated successfully');
      } else {
        const created = await create_test_result(formData);
        setTestResults(prev => [...prev, created]);
        setToast('Test result created successfully');
      }
      setShowModal(false);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this test result?')) return;
    try {
      await delete_test_result(id);
      setTestResults(prev => prev.filter(t => t.id !== id));
      setToast('Test result deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleRerun = async (test: TestResult) => {
    setRerunning(test.id);
    try {
      const duplicated = await create_test_result({
        service_id: test.service_id,
        endpoint_id: test.endpoint_id,
        test_type: test.test_type,
        test_name: test.test_name,
      });
      const withRunningStatus = { ...duplicated, status: 'running' as TestStatus };
      setTestResults(prev => [...prev, withRunningStatus]);
      setToast('Test rerun started');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setRerunning(null);
    }
  };

  const columns: Column<TestResult>[] = [
    {
      key: 'service_id',
      header: 'Service',
      render: (value) => getServiceName(String(value)),
    },
    {
      key: 'endpoint_id',
      header: 'Endpoint',
      render: (value) => getEndpointPath(value as string | null),
    },
    {
      key: 'test_type',
      header: 'Test Type',
      render: (value) => (
        <span className="pill" style={{ backgroundColor: 'var(--info-color)', color: 'white' }}>
          {String(value)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`pill pill-${value}`}>
          {String(value)}
        </span>
      ),
    },
    {
      key: 'execution_time_ms',
      header: 'Execution Time',
      render: (value, row) => {
        if (!value) return '-';
        const time = Number(value);
        const baseline = row.baseline_time_ms;
        if (baseline && baseline > 0) {
          const variance = Math.round(((time - baseline) / baseline) * 100);
          const sign = variance > 0 ? '+' : '';
          return (
            <div>
              <div>{time}ms</div>
              <small style={{ color: variance > 10 ? 'var(--error-color)' : 'var(--text-secondary)' }}>
                {sign}{variance}% vs baseline
              </small>
            </div>
          );
        }
        return `${time}ms`;
      },
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString(),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button 
            className="btn btn-sm btn-secondary" 
            onClick={() => handleRerun(row)}
            disabled={rerunning === row.id}
          >
            {rerunning === row.id ? 'Running...' : 'Rerun'}
          </button>
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-secondary" onClick={() => handleDelete(row.id)}>
            Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Results</h1>
        <p className="page-description">View and manage migration test results</p>
      </div>

      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Service</label>
          <select
            className="form-select"
            value={filters.service_id || ''}
            onChange={(e) => handleFilterChange('service_id', e.target.value)}
          >
            <option value="">All Services</option>
            {services.map(service => (
              <option key={service.id} value={service.id}>{service.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Test Types</label>
          <div className="checkbox-group">
            {TEST_TYPE_OPTIONS.map(type => (
              <div key={type} className="checkbox-item">
                <input
                  type="checkbox"
                  className="checkbox-input"
                  checked={filters.test_type?.includes(type) || false}
                  onChange={(e) => handleTestTypeFilter(type, e.target.checked)}
                />
                <label>{type}</label>
              </div>
            ))}
          </div>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {TEST_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add Test Result
        </button>
      </div>

      <DataTable
        data={testResults}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No test results found."
      />

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingTest ? 'Edit Test Result' : 'Create Test Result'}
              </h3>
              <button className="btn btn-sm btn-secondary" onClick={() => setShowModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Service *</label>
                  <select
                    className="form-select"
                    value={formData.service_id}
                    onChange={(e) => setFormData(prev => ({ ...prev, service_id: e.target.value }))}
                    required
                  >
                    <option value="">Select Service</option>
                    {services.map(service => (
                      <option key={service.id} value={service.id}>{service.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Endpoint (Optional)</label>
                  <select
                    className="form-select"
                    value={formData.endpoint_id || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, endpoint_id: e.target.value || null }))}
                  >
                    <option value="">All endpoints</option>
                    {endpoints.filter(e => e.service_id === formData.service_id).map(endpoint => (
                      <option key={endpoint.id} value={endpoint.id}>
                        {endpoint.method} {endpoint.path}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Test Type *</label>
                  <select
                    className="form-select"
                    value={formData.test_type}
                    onChange={(e) => setFormData(prev => ({ ...prev, test_type: e.target.value as TestType }))}
                    required
                  >
                    {TEST_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Test Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.test_name || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, test_name: e.target.value || null }))}
                    placeholder="e.g., User Authentication Flow"
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : (editingTest ? 'Update' : 'Create')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">{toast}</div>
      )}
    </div>
  );
}

export default TestResultsPage;