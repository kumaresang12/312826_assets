import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_test_comparisons, list_projects, list_entities, create_test_comparison, update_test_comparison, delete_test_comparison, run_test_comparison } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { TestComparisonResponse, TestComparisonCreate, TestComparisonUpdate, TestComparisonListParams, TestResult, ProjectResponse, EntityResponse } from '../types';
import { TEST_RESULT_OPTIONS } from '../types';

const resultPillClass = (r: TestResult) => {
  switch (r) {
    case 'passed': return 'pill pill-green';
    case 'failed': return 'pill pill-red';
    case 'pending': return 'pill pill-gray';
    default: return 'pill pill-gray';
  }
};

export default function TestComparisonsPage() {
  const [searchParams] = useSearchParams();
  const [tests, setTests] = useState<TestComparisonResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [entities, setEntities] = useState<EntityResponse[]>([]);
  const [filteredEntities, setFilteredEntities] = useState<EntityResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestComparisonListParams>({
    project_id: searchParams.get('project_id') || undefined,
    entity_id: searchParams.get('entity_id') || undefined,
    test_result: (searchParams.get('test_result') as TestResult) || undefined,
    page: 1,
    page_size: 20,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editTest, setEditTest] = useState<TestComparisonResponse | null>(null);
  const [form, setForm] = useState<TestComparisonCreate>({ entity_id: '', test_name: '', cpp_output: '', laravel_output: '' });
  const [saving, setSaving] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [runningId, setRunningId] = useState<string | null>(null);

  const loadData = async (params: TestComparisonListParams) => {
    setLoading(true);
    setError(null);
    try {
      const [testsRes, projectsRes, entitiesRes] = await Promise.all([
        list_test_comparisons(params),
        list_projects({ page_size: 100 }),
        list_entities({ page_size: 100 }),
      ]);
      setTests(testsRes.items);
      setTotal(testsRes.total);
      setProjects(projectsRes.items);
      setEntities(entitiesRes.items);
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
    if (filters.project_id) {
      setFilteredEntities(entities.filter(e => e.project_id === filters.project_id));
    } else {
      setFilteredEntities(entities);
    }
  }, [filters.project_id, entities]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const openCreate = () => {
    setEditTest(null);
    setForm({ entity_id: filters.entity_id || '', test_name: '', cpp_output: '', laravel_output: '' });
    setModalOpen(true);
  };

  const openEdit = (t: TestComparisonResponse) => {
    setEditTest(t);
    setForm({
      entity_id: t.entity_id,
      test_name: t.test_name,
      test_description: t.test_description || '',
      cpp_output: t.cpp_output,
      laravel_output: t.laravel_output,
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editTest) {
        const data: TestComparisonUpdate = {
          test_name: form.test_name,
          test_description: form.test_description,
          cpp_output: form.cpp_output,
          laravel_output: form.laravel_output,
        };
        await update_test_comparison(editTest.id, data);
        setToast('Test comparison updated');
      } else {
        await create_test_comparison(form);
        setToast('Test comparison created');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this test comparison?')) return;
    try {
      await delete_test_comparison(id);
      setToast('Test comparison deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleRunTest = async (id: string) => {
    setRunningId(id);
    try {
      const result = await run_test_comparison(id);
      setTests(prev => prev.map(t => t.id === id ? result : t));
      setToast('Test executed successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setRunningId(null);
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedId(prev => prev === id ? null : id);
  };

  const columns: Column<TestComparisonResponse>[] = [
    { key: 'test_name', header: 'Test Name' },
    { key: 'entity_name', header: 'Entity' },
    { key: 'test_result', header: 'Result', render: (v) => <span className={resultPillClass(v as TestResult)}>{v}</span> },
    { key: 'executed_at', header: 'Executed', render: (v) => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];

  const renderExpanded = (test: TestComparisonResponse) => (
    <div>
      <div className="output-comparison">
        <div className="output-panel">
          <h4>C++ Output</h4>
          <pre>{test.cpp_output}</pre>
        </div>
        <div className="output-panel">
          <h4>Laravel Output</h4>
          <pre>{test.laravel_output}</pre>
        </div>
      </div>
      {test.difference_details && (
        <div className="diff-details">
          <h4>Differences</h4>
          <pre>{test.difference_details}</pre>
        </div>
      )}
    </div>
  );

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Comparisons</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Test</button>
      </div>
      <div className="filters">
        <select
          className="filter-select"
          value={filters.project_id || ''}
          onChange={e => setFilters(f => ({ ...f, project_id: e.target.value || undefined, entity_id: undefined, page: 1 }))}
        >
          <option value="">All Projects</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.entity_id || ''}
          onChange={e => setFilters(f => ({ ...f, entity_id: e.target.value || undefined, page: 1 }))}
        >
          <option value="">All Entities</option>
          {filteredEntities.map(e => <option key={e.id} value={e.id}>{e.cpp_class_name}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.test_result || ''}
          onChange={e => setFilters(f => ({ ...f, test_result: e.target.value as TestResult || undefined, page: 1 }))}
        >
          <option value="">All Results</option>
          {TEST_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : error ? (
          <div className="card-body"><p>Error: {error}</p></div>
        ) : tests.length === 0 ? (
          <div className="empty-state">
            <p>No test comparisons found.</p>
            <button className="btn btn-primary" onClick={openCreate}>Create First Test</button>
          </div>
        ) : (
          <>
            <DataTable
              data={tests}
              columns={columns}
              getRowId={t => t.id}
              onRowClick={t => toggleExpand(t.id)}
              expandedId={expandedId}
              renderExpanded={renderExpanded}
              actions={t => (
                <div className="actions">
                  <button className="btn btn-secondary" onClick={() => handleRunTest(t.id)} disabled={runningId === t.id} title="Run Test">
                    {runningId === t.id ? 'Running...' : 'Run'}
                  </button>
                  <button className="btn btn-icon" onClick={() => openEdit(t)} title="Edit">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                  </button>
                  <button className="btn btn-icon" onClick={() => handleDelete(t.id)} title="Delete">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                  </button>
                </div>
              )}
            />
            <div className="pagination">
              <span className="pagination-info">Showing {tests.length} of {total}</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <button className="btn btn-secondary" disabled={tests.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editTest ? 'Edit Test Comparison' : 'New Test Comparison'}</h3>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Entity</label>
                <select className="form-select" value={form.entity_id} onChange={e => setForm(f => ({ ...f, entity_id: e.target.value }))} disabled={!!editTest}>
                  <option value="">Select entity</option>
                  {entities.map(e => <option key={e.id} value={e.id}>{e.cpp_class_name} ({e.project_name})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Test Name</label>
                <input className="form-input" value={form.test_name} onChange={e => setForm(f => ({ ...f, test_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Test Description</label>
                <textarea className="form-textarea" value={form.test_description || ''} onChange={e => setForm(f => ({ ...f, test_description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">C++ Output</label>
                <textarea className="form-textarea code" value={form.cpp_output} onChange={e => setForm(f => ({ ...f, cpp_output: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Laravel Output</label>
                <textarea className="form-textarea code" value={form.laravel_output} onChange={e => setForm(f => ({ ...f, laravel_output: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.entity_id || !form.test_name || !form.cpp_output || !form.laravel_output}>
                {saving ? 'Saving...' : editTest ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}