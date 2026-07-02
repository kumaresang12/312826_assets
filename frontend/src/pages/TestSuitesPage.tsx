import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { 
  get_test_suites, 
  create_test_suite, 
  update_test_suite, 
  delete_test_suite,
  run_test_suite,
  get_components
} from '../api-client'
import type { 
  TestSuiteResponse, 
  TestSuiteCreateRequest, 
  TestSuiteUpdateRequest,
  TestSuiteListParams,
  TestSuiteStatus,
  TestType,
  ComponentResponse
} from '../types'
import { TEST_SUITE_STATUS_OPTIONS, TEST_TYPE_OPTIONS } from '../types'

export default function TestSuitesPage() {
  const [testSuites, setTestSuites] = useState<TestSuiteResponse[]>([])
  const [components, setComponents] = useState<ComponentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<TestSuiteListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedTestSuite, setSelectedTestSuite] = useState<TestSuiteResponse | null>(null)
  const [runningTests, setRunningTests] = useState<string[]>([])
  const [createForm, setCreateForm] = useState<TestSuiteCreateRequest>({
    component_id: '',
    name: '',
    description: '',
    type: 'unit',
    test_framework: '',
    test_command: ''
  })
  const [editForm, setEditForm] = useState<TestSuiteUpdateRequest>({})
  const [toast, setToast] = useState<string | null>(null)
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    filters: true
  })

  useEffect(() => {
    loadComponents()
  }, [])

  useEffect(() => {
    loadData()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadComponents = async () => {
    try {
      const response = await get_components()
      setComponents(response.components)
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const loadData = async () => {
    setLoading(true)
    try {
      const response = await get_test_suites(filters)
      setTestSuites(response.test_suites)
    } catch (error) {
      setToast((error as Error).message)
    }
    setLoading(false)
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newTestSuite = await create_test_suite(createForm)
      setTestSuites(prev => [newTestSuite, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        component_id: '',
        name: '',
        description: '',
        type: 'unit',
        test_framework: '',
        test_command: ''
      })
      setToast('Test suite created successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTestSuite) return
    try {
      const updatedTestSuite = await update_test_suite(selectedTestSuite.id, editForm)
      setTestSuites(prev => prev.map(ts => ts.id === updatedTestSuite.id ? updatedTestSuite : ts))
      setShowEditModal(false)
      setSelectedTestSuite(null)
      setEditForm({})
      setToast('Test suite updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleDelete = async (testSuite: TestSuiteResponse) => {
    if (!window.confirm(`Delete test suite "${testSuite.name}"?`)) return
    try {
      await delete_test_suite(testSuite.id)
      setTestSuites(prev => prev.filter(ts => ts.id !== testSuite.id))
      setToast('Test suite deleted successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleRunTest = async (testSuite: TestSuiteResponse) => {
    setRunningTests(prev => [...prev, testSuite.id])
    try {
      await run_test_suite(testSuite.id)
      setToast('Test execution started successfully')
      setTimeout(() => loadData(), 2000)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setRunningTests(prev => prev.filter(id => id !== testSuite.id))
    }
  }

  const openEditModal = (testSuite: TestSuiteResponse) => {
    setSelectedTestSuite(testSuite)
    setEditForm({
      name: testSuite.name,
      description: testSuite.description,
      status: testSuite.status,
      test_framework: testSuite.test_framework,
      test_command: testSuite.test_command,
      expected_coverage: testSuite.expected_coverage
    })
    setShowEditModal(true)
  }

  const getCoverageColor = (coverage: number) => {
    if (coverage < 30) return 'progress-low'
    if (coverage < 70) return 'progress-medium'
    return 'progress-high'
  }

  const handleTypeFilter = (type: TestType) => {
    const currentTypes = filters.type || []
    const newTypes = currentTypes.includes(type)
      ? currentTypes.filter(t => t !== type)
      : [...currentTypes, type]
    setFilters(prev => ({ ...prev, type: newTypes.length > 0 ? newTypes : undefined }))
  }

  const columns: Column<TestSuiteResponse>[] = [
    {
      key: 'name',
      header: 'Name'
    },
    {
      key: 'component_name',
      header: 'Component'
    },
    {
      key: 'type',
      header: 'Type',
      render: (value) => (
        <div className={`status-pill type-${value}`}>
          {String(value)}
        </div>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <div className={`status-pill status-${value}`}>
          {String(value)}
        </div>
      )
    },
    {
      key: 'expected_coverage',
      header: 'Expected',
      render: (value) => `${value}%`
    },
    {
      key: 'last_coverage',
      header: 'Last Coverage',
      render: (value) => value !== null ? (
        <div className="progress-bar">
          <div 
            className={`progress-fill ${getCoverageColor(Number(value))}`}
            style={{ width: `${value}%` }}
          />
        </div>
      ) : '-'
    },
    {
      key: 'last_run_at',
      header: 'Last Run',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : 'Never'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          <button 
            className="button button-primary button-sm"
            onClick={() => handleRunTest(row)}
            disabled={runningTests.includes(row.id)}
          >
            {runningTests.includes(row.id) ? 'Running...' : 'Run Tests'}
          </button>
          <button 
            className="button button-secondary button-sm"
            onClick={() => openEditModal(row)}
          >
            Edit
          </button>
          <button 
            className="button button-danger button-sm"
            onClick={() => handleDelete(row)}
          >
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Suites</h1>
        <button 
          className="button button-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Add Test Suite
        </button>
      </div>

      <div className="card filters-section">
        <div 
          className="filters-header"
          onClick={() => setOpenSections(prev => ({ ...prev, filters: !prev.filters }))}
        >
          <h3 className="filters-title">Filters</h3>
        </div>
        {openSections.filters && (
          <div className="filters-content">
            <div className="form-group">
              <label className="form-label">Component</label>
              <select 
                className="form-select"
                value={filters.component_id || ''}
                onChange={(e) => setFilters(prev => ({ 
                  ...prev, 
                  component_id: e.target.value || undefined 
                }))}
              >
                <option value="">All Components</option>
                {components.map(component => (
                  <option key={component.id} value={component.id}>{component.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select 
                className="form-select"
                value={filters.status || ''}
                onChange={(e) => setFilters(prev => ({ 
                  ...prev, 
                  status: e.target.value as TestSuiteStatus || undefined 
                }))}
              >
                <option value="">All</option>
                {TEST_SUITE_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Type</label>
              <div className="checkbox-group">
                {TEST_TYPE_OPTIONS.map(type => (
                  <div key={type} className="checkbox-item">
                    <input 
                      type="checkbox"
                      checked={(filters.type || []).includes(type)}
                      onChange={() => handleTypeFilter(type)}
                    />
                    <span>{type}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Search</label>
              <input 
                type="text"
                className="form-input"
                value={filters.search || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value || undefined }))}
                placeholder="Search test suites..."
              />
            </div>
          </div>
        )}
      </div>

      <DataTable 
        data={testSuites}
        columns={columns}
        loading={loading}
        emptyMessage="No test suites found."
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Test Suite</h2>
              <button 
                className="button button-secondary"
                onClick={() => setShowCreateModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Component *</label>
                  <select 
                    className="form-select"
                    required
                    value={createForm.component_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, component_id: e.target.value }))}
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
                <div className="form-group">
                  <label className="form-label">Type *</label>
                  <select 
                    className="form-select"
                    required
                    value={createForm.type}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, type: e.target.value as TestType }))}
                  >
                    {TEST_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Test Framework</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={createForm.test_framework}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, test_framework: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Test Command</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={createForm.test_command}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, test_command: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button"
                  className="button button-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="button button-primary">
                  Create Test Suite
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && selectedTestSuite && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Test Suite</h2>
              <button 
                className="button button-secondary"
                onClick={() => setShowEditModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={editForm.name || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea 
                    className="form-textarea"
                    value={editForm.description || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select 
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as TestSuiteStatus }))}
                  >
                    {TEST_SUITE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Test Framework</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={editForm.test_framework || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, test_framework: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Test Command</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={editForm.test_command || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, test_command: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Expected Coverage (%)</label>
                  <input 
                    type="number"
                    className="form-input"
                    min="0"
                    max="100"
                    value={editForm.expected_coverage || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, expected_coverage: Number(e.target.value) }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button"
                  className="button button-secondary"
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="button button-primary">
                  Update Test Suite
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}