import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_test_suites, create_test_suite, update_test_suite, delete_test_suite, get_components } from '../api-client';
import type { TestSuiteResponse, TestSuiteRequest, TestSuiteListParams, ComponentResponse } from '../types';
import { TEST_STATUS_OPTIONS, TEST_TYPE_OPTIONS } from '../types';

export default function TestSuitesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [testSuites, setTestSuites] = useState<TestSuiteResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingTestSuite, setEditingTestSuite] = useState<TestSuiteResponse | null>(null);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [filters, setFilters] = useState<TestSuiteListParams>({
    type: [],
    status: (searchParams.get('status') as any) || '',
    component_id: searchParams.get('component_id') || '',
    search: searchParams.get('search') || '',
    page: Number(searchParams.get('page')) || 1,
    page_size: Number(searchParams.get('page_size')) || 20
  });
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    filters: true,
    advanced: false
  });
  const [form, setForm] = useState<TestSuiteRequest>({
    name: '',
    type: 'unit',
    component_id: '',
    status: 'not_started',
    coverage_percent: null,
    test_count: 0,
    passing_tests: 0,
    framework: null
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadComponents();
  }, []);

  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    const timer = setTimeout(() => {
      loadTestSuites({ ...filters, type: selectedTypes });
    }, 300);
    setDebounce(timer);
    return () => clearTimeout(timer);
  }, [filters, selectedTypes]);

  const loadTestSuites = async (params: TestSuiteListParams) => {
    try {
      setLoading(true);
      const cleanParams = Object.fromEntries(
        Object.entries(params).filter(([k, v]) => {
          if (k === 'type') return Array.isArray(v) && v.length > 0;
          return v !== undefined && v !== '';
        })
      );
      const response = await get_test_suites(cleanParams);
      setTestSuites(response.items);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadComponents = async () => {
    try {
      const response = await get_components({ page_size: 100 });
      setComponents(response.items);
    } catch (err) {
      console.error('Failed to load components:', err);
    }
  };

  const handleFilterChange = (key: keyof TestSuiteListParams, value: any) => {
    const newFilters = { ...filters, [key]: value, page: 1 };
    setFilters(newFilters);
    
    const newParams = new URLSearchParams();
    Object.entries(newFilters).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null) {
        newParams.set(k, String(v));
      }
    });
    setSearchParams(newParams);
  };

  const handleTypeChange = (type: string, checked: boolean) => {
    const newSelected = checked 
      ? [...selectedTypes, type]
      : selectedTypes.filter(t => t !== type);
    setSelectedTypes(newSelected);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newTestSuite = await create_test_suite(form);
      setTestSuites([...testSuites, newTestSuite]);
      setShowModal(false);
      resetForm();
      setToast('Test suite created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTestSuite) return;
    try {
      const updated = await update_test_suite(editingTestSuite.id, form);
      setTestSuites(testSuites.map(ts => ts.id === updated.id ? updated : ts));
      setShowModal(false);
      setEditingTestSuite(null);
      resetForm();
      setToast('Test suite updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this test suite?')) return;
    try {
      await delete_test_suite(id);
      setTestSuites(testSuites.filter(ts => ts.id !== id));
      setToast('Test suite deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleQuickStatusUpdate = async (id: string, status: TestSuiteResponse['status']) => {
    try {
      const testSuite = testSuites.find(ts => ts.id === id);
      if (!testSuite) return;
      
      const request: TestSuiteRequest = {
        name: testSuite.name,
        type: testSuite.type,
        component_id: testSuite.component_id,
        status,
        coverage_percent: testSuite.coverage_percent,
        test_count: testSuite.test_count,
        passing_tests: testSuite.passing_tests,
        framework: testSuite.framework
      };
      
      const updated = await update_test_suite(id, request);
      setTestSuites(testSuites.map(ts => ts.id === updated.id ? updated : ts));
      setToast('Status updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = (testSuite: TestSuiteResponse) => {
    setEditingTestSuite(testSuite);
    setForm({
      name: testSuite.name,
      type: testSuite.type,
      component_id: testSuite.component_id,
      status: testSuite.status,
      coverage_percent: testSuite.coverage_percent,
      test_count: testSuite.test_count,
      passing_tests: testSuite.passing_tests,
      framework: testSuite.framework
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setForm({
      name: '',
      type: 'unit',
      component_id: '',
      status: 'not_started',
      coverage_percent: null,
      test_count: 0,
      passing_tests: 0,
      framework: null
    });
  };

  const getComponentName = (componentId: string) => {
    const component = components.find(c => c.id === componentId);
    return component?.name || 'Unknown';
  };

  const getStatusBadgeClass = (status: string) => {
    const map: Record<string, string> = {
      not_started: 'badge-not-started',
      in_progress: 'badge-in-progress',
      completed: 'badge-completed',
      failed: 'badge-failed'
    };
    return map[status] || 'badge-not-started';
  };

  const getTypeBadgeClass = (type: string) => {
    const map: Record<string, string> = {
      unit: 'badge-unit',
      integration: 'badge-integration',
      e2e: 'badge-e2e'
    };
    return map[type] || 'badge-unit';
  };

  const getCoverageBarClass = (coverage: number | null) => {
    if (!coverage) return 'progress-low';
    if (coverage < 50) return 'progress-low';
    if (coverage < 80) return 'progress-medium';
    return 'progress-high';
  };

  const columns: Column<TestSuiteResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'type',
      header: 'Type',
      render: (value) => <span className={`badge ${getTypeBadgeClass(String(value))}`}>{String(value)}</span>
    },
    {
      key: 'component_id',
      header: 'Component',
      render: (value) => getComponentName(String(value))
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select 
          value={String(value)}
          onChange={(e) => handleQuickStatusUpdate(row.id, e.target.value as TestSuiteResponse['status'])}
          className={`badge ${getStatusBadgeClass(String(value))}`}
          style={{ border: 'none', background: 'transparent' }}
        >
          {TEST_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      )
    },
    {
      key: 'coverage_percent',
      header: 'Coverage',
      render: (value) => {
        if (value === null) return '-';
        const coverage = Number(value);
        return (
          <div>
            <div className="progress-bar">
              <div 
                className={`progress-fill ${getCoverageBarClass(coverage)}`}
                style={{ width: `${coverage}%` }}
              ></div>
            </div>
            <div>{coverage}%</div>
          </div>
        );
      }
    },
    { 
      key: 'test_count', 
      header: 'Tests',
      render: (value, row) => `${row.passing_tests}/${value}`
    },
    { key: 'framework', header: 'Framework' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button onClick={() => openEditModal(row)} className="icon-button">✏️</button>
          <button onClick={() => handleDelete(row.id)} className="icon-button">🗑️</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Suites</h1>
        <button onClick={() => setShowModal(true)} className="button button-primary">
          + Add Test Suite
        </button>
      </div>

      <div className="filters">
        <div className="filters-header" onClick={() => setOpenSections({...openSections, filters: !openSections.filters})}>
          <h3>Filters {openSections.filters ? '▼' : '▶'}</h3>
        </div>
        
        {openSections.filters && (
          <div className="filters-grid">
            <div className="form-group">
              <label className="form-label">Search</label>
              <input
                type="text"
                className="form-input"
                value={filters.search || ''}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                placeholder="Search test suites..."
              />
            </div>

            <div className="form-group">
              <label className="form-label">Status</label>
              <select
                className="form-select"
                value={filters.status || ''}
                onChange={(e) => handleFilterChange('status', e.target.value)}
              >
                <option value="">All</option>
                {TEST_STATUS_OPTIONS.map(s => (
                  <option key={s} value={s}>{s.replace('_', ' ')}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Component</label>
              <select
                className="form-select"
                value={filters.component_id || ''}
                onChange={(e) => handleFilterChange('component_id', e.target.value)}
              >
                <option value="">All</option>
                {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Test Type</label>
              <div className="checkbox-group">
                {TEST_TYPE_OPTIONS.map(type => (
                  <div key={type} className="checkbox-item">
                    <input
                      type="checkbox"
                      checked={selectedTypes.includes(type)}
                      onChange={(e) => handleTypeChange(type, e.target.checked)}
                    />
                    <label>{type}</label>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {loading ? (
        <div className="loading">Loading test suites...</div>
      ) : error ? (
        <div className="card">Error: {error}</div>
      ) : (
        <DataTable data={testSuites} columns={columns} />
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingTestSuite ? 'Edit Test Suite' : 'Create Test Suite'}</h2>
              <button onClick={() => setShowModal(false)} className="icon-button">✕</button>
            </div>
            
            <form onSubmit={editingTestSuite ? handleEdit : handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.name}
                    onChange={(e) => setForm({...form, name: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Type *</label>
                  <select
                    className="form-select"
                    value={form.type}
                    onChange={(e) => setForm({...form, type: e.target.value as any})}
                    required
                  >
                    {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Component *</label>
                  <select
                    className="form-select"
                    value={form.component_id}
                    onChange={(e) => setForm({...form, component_id: e.target.value})}
                    required
                  >
                    <option value="">Select component...</option>
                    {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Coverage Percentage</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.coverage_percent || ''}
                    onChange={(e) => setForm({...form, coverage_percent: Number(e.target.value) || null})}
                    min="0"
                    max="100"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Test Count</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.test_count}
                    onChange={(e) => setForm({...form, test_count: Number(e.target.value)})}
                    min="0"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Passing Tests</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.passing_tests}
                    onChange={(e) => setForm({...form, passing_tests: Number(e.target.value)})}
                    min="0"
                    max={form.test_count}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Framework</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.framework || ''}
                    onChange={(e) => setForm({...form, framework: e.target.value || null})}
                    placeholder="e.g., Jest, Cypress, Playwright"
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" onClick={() => setShowModal(false)} className="button button-secondary">
                  Cancel
                </button>
                <button type="submit" className="button button-primary">
                  {editingTestSuite ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)} className="icon-button">✕</button>
        </div>
      )}
    </div>
  );
}