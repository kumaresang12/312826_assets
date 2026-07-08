import { useState, useEffect } from 'react';
import { get_test_cases, get_components, get_migration_projects, create_test_case, update_test_case, delete_test_case } from '../api-client';
import { TEST_TYPE_OPTIONS, TEST_STATUS_OPTIONS } from '../types';
import type { TestCaseResponse, TestCaseListParams, CreateTestCaseInput, UpdateTestCaseInput, ComponentResponse, MigrationProjectResponse, TestType, TestStatus } from '../types';
import DataTable, { type Column } from '../components/DataTable';

export default function TestCasesPage() {
  const [testCases, setTestCases] = useState<TestCaseResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [projects, setProjects] = useState<MigrationProjectResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestCaseListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingTestCase, setEditingTestCase] = useState<TestCaseResponse | null>(null);
  const [createForm, setCreateForm] = useState<CreateTestCaseInput>({
    component_id: '',
    name: '',
    test_type: 'unit'
  });
  const [editForm, setEditForm] = useState<UpdateTestCaseInput | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadTestCases = async (params: TestCaseListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_test_cases(params);
      setTestCases(response.items);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadComponents = async () => {
    try {
      const response = await get_components();
      setComponents(response.items);
    } catch (err) {
      console.error('Failed to load components:', err);
    }
  };

  const loadProjects = async () => {
    try {
      const response = await get_migration_projects();
      setProjects(response.items);
    } catch (err) {
      console.error('Failed to load projects:', err);
    }
  };

  useEffect(() => {
    loadTestCases(filters);
  }, [filters]);

  useEffect(() => {
    loadComponents();
    loadProjects();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined }));
    }, 300));
  };

  const handleComponentFilter = (componentId: string) => {
    setFilters(prev => ({ 
      ...prev, 
      component_id: componentId || undefined 
    }));
  };

  const handleProjectFilter = (projectId: string) => {
    setFilters(prev => ({ 
      ...prev, 
      project_id: projectId || undefined 
    }));
  };

  const handleTestTypeFilter = (testType: string) => {
    setFilters(prev => ({ 
      ...prev, 
      test_type: testType ? testType as TestType : undefined 
    }));
  };

  const handleStatusFilter = (status: string) => {
    setFilters(prev => ({ 
      ...prev, 
      status: status ? status as TestStatus : undefined 
    }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newTestCase = await create_test_case(createForm);
      setTestCases(prev => [newTestCase, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        component_id: '',
        name: '',
        test_type: 'unit'
      });
      setToast('Test case created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTestCase || !editForm) return;
    
    try {
      const updatedTestCase = await update_test_case(editingTestCase.id, editForm);
      setTestCases(prev => prev.map(tc => tc.id === editingTestCase.id ? updatedTestCase : tc));
      setShowEditModal(false);
      setEditingTestCase(null);
      setEditForm(null);
      setToast('Test case updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (testCase: TestCaseResponse) => {
    if (!window.confirm(`Delete test case "${testCase.name}"?`)) return;
    
    try {
      await delete_test_case(testCase.id);
      setTestCases(prev => prev.filter(tc => tc.id !== testCase.id));
      setToast('Test case deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStatusChange = async (testCase: TestCaseResponse, newStatus: TestStatus) => {
    try {
      const updatedTestCase = await update_test_case(testCase.id, {
        component_id: testCase.component_id,
        name: testCase.name,
        description: testCase.description,
        test_type: testCase.test_type,
        test_code: testCase.test_code,
        expected_result: testCase.expected_result,
        status: newStatus,
        error_message: testCase.error_message
      });
      setTestCases(prev => prev.map(tc => tc.id === testCase.id ? updatedTestCase : tc));
      setToast('Status updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = (testCase: TestCaseResponse) => {
    setEditingTestCase(testCase);
    setEditForm({
      component_id: testCase.component_id,
      name: testCase.name,
      description: testCase.description,
      test_type: testCase.test_type,
      test_code: testCase.test_code,
      expected_result: testCase.expected_result,
      status: testCase.status,
      error_message: testCase.error_message
    });
    setShowEditModal(true);
  };

  const columns: Column<TestCaseResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'component_name', header: 'Component' },
    { key: 'project_name', header: 'Project' },
    { 
      key: 'test_type', 
      header: 'Test Type',
      render: (value) => (
        <span className={`test-type-badge test-type-${value}`}>{value as string}</span>
      )
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value, row) => (
        <select 
          className="form-select"
          value={value as string}
          onChange={(e) => handleStatusChange(row, e.target.value as TestStatus)}
        >
          {TEST_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    { 
      key: 'last_run_at', 
      header: 'Last Run',
      render: (value) => value ? new Date(value as string).toLocaleString() : 'Never'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row)}>
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Test Cases</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Test Case
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search test cases..."
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Component</label>
          <select
            className="form-select"
            value={filters.component_id || ''}
            onChange={(e) => handleComponentFilter(e.target.value)}
          >
            <option value="">All Components</option>
            {components.map(component => (
              <option key={component.id} value={component.id}>{component.name}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Project</label>
          <select
            className="form-select"
            value={filters.project_id || ''}
            onChange={(e) => handleProjectFilter(e.target.value)}
          >
            <option value="">All Projects</option>
            {projects.map(project => (
              <option key={project.id} value={project.id}>{project.name}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Test Type</label>
          <select
            className="form-select"
            value={filters.test_type || ''}
            onChange={(e) => handleTestTypeFilter(e.target.value)}
          >
            <option value="">All Types</option>
            {TEST_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => handleStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            {TEST_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="card">
          <div className="card-body">
            <div style={{ color: 'var(--danger)' }}>Error: {error}</div>
          </div>
        </div>
      )}

      <DataTable 
        data={testCases} 
        columns={columns} 
        loading={loading}
        emptyMessage="No test cases found"
      />

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Create Test Case</h2>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Component *</label>
                    <select
                      className="form-select"
                      value={createForm.component_id}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, component_id: e.target.value }))}
                      required
                    >
                      <option value="">Select Component</option>
                      {components.map(component => (
                        <option key={component.id} value={component.id}>{component.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.name}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Test Type *</label>
                    <select
                      className="form-select"
                      value={createForm.test_type}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, test_type: e.target.value as TestType }))}
                      required
                    >
                      {TEST_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-textarea"
                      value={createForm.description || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value || undefined }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Test Code</label>
                    <textarea
                      className="form-textarea"
                      value={createForm.test_code || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, test_code: e.target.value || undefined }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Expected Result</label>
                    <textarea
                      className="form-textarea"
                      value={createForm.expected_result || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, expected_result: e.target.value || undefined }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Test Case
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Test Case</h2>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Component *</label>
                    <select
                      className="form-select"
                      value={editForm.component_id}
                      onChange={(e) => setEditForm(prev => prev ? ({ ...prev, component_id: e.target.value }) : null)}
                      required
                    >
                      <option value="">Select Component</option>
                      {components.map(component => (
                        <option key={component.id} value={component.id}>{component.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.name}
                      onChange={(e) => setEditForm(prev => prev ? ({ ...prev, name: e.target.value }) : null)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Test Type *</label>
                    <select
                      className="form-select"
                      value={editForm.test_type}
                      onChange={(e) => setEditForm(prev => prev ? ({ ...prev, test_type: e.target.value as TestType }) : null)}
                      required
                    >
                      {TEST_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={editForm.status}
                      onChange={(e) => setEditForm(prev => prev ? ({ ...prev, status: e.target.value as TestStatus }) : null)}
                    >
                      {TEST_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-textarea"
                      value={editForm.description || ''}
                      onChange={(e) => setEditForm(prev => prev ? ({ ...prev, description: e.target.value || null }) : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Test Code</label>
                    <textarea
                      className="form-textarea"
                      value={editForm.test_code || ''}
                      onChange={(e) => setEditForm(prev => prev ? ({ ...prev, test_code: e.target.value || null }) : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Expected Result</label>
                    <textarea
                      className="form-textarea"
                      value={editForm.expected_result || ''}
                      onChange={(e) => setEditForm(prev => prev ? ({ ...prev, expected_result: e.target.value || null }) : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Error Message</label>
                    <textarea
                      className="form-textarea"
                      value={editForm.error_message || ''}
                      onChange={(e) => setEditForm(prev => prev ? ({ ...prev, error_message: e.target.value || null }) : null)}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Test Case
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${error ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}