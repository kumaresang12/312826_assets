import React, { useEffect, useState, useCallback } from 'react';
import { list_test_results, list_projects, list_components, create_test_result, delete_test_result } from '../api-client';
import type { TestResultResponse, TestResultCreate, TestResultListParams, TestType, ProjectResponse, ComponentResponse } from '../types';
import { TEST_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TestResultsPage() {
  const [testResults, setTestResults] = useState<TestResultResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestResultListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<TestResultCreate>({ project_id: '', test_type: 'unit', total_tests: 0, passed_tests: 0 });
  const [saving, setSaving] = useState(false);
  const [filteredComponents, setFilteredComponents] = useState<ComponentResponse[]>([]);
  const loadData = useCallback(async (params: TestResultListParams) => {
    setLoading(true);
    try {
      const [testData, projData, compData] = await Promise.all([
        list_test_results(params),
        list_projects(),
        list_components(),
      ]);
      setTestResults(testData.items);
      setProjects(projData.items);
      setComponents(compData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    loadData(filters);
  }, [filters, loadData]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  useEffect(() => {
    if (form.project_id) {
      setFilteredComponents(components.filter((c) => c.project_id === form.project_id));
    } else {
      setFilteredComponents([]);
    }
  }, [form.project_id, components]);
  const handleCreate = async () => {
    setSaving(true);
    try {
      const created = await create_test_result(form);
      setTestResults((prev) => [created, ...prev]);
      setShowModal(false);
      setForm({ project_id: '', test_type: 'unit', total_tests: 0, passed_tests: 0 });
      setToast('Test result recorded successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this test result?')) return;
    try {
      await delete_test_result(id);
      setTestResults((prev) => prev.filter((t) => t.id !== id));
      setToast('Test result deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getCoverageClass = (coverage: number | null) => {
    if (coverage === null) return '';
    if (coverage >= 80) return 'coverage-high';
    if (coverage >= 50) return 'coverage-medium';
    return 'coverage-low';
  };
  const columns: Column<TestResultResponse>[] = [
    { key: 'project_name', header: 'Project' },
    { key: 'component_name', header: 'Component', render: (val) => val || '-' },
    { key: 'test_type', header: 'Type', render: (val) => <span className="pill pill-blue">{val}</span> },
    {
      key: 'passed',
      header: 'Status',
      render: (val) => <span className={`pill ${val ? 'pill-green' : 'pill-red'}`}>{val ? 'Passed' : 'Failed'}</span>,
    },
    {
      key: 'coverage_percent',
      header: 'Coverage',
      render: (val) => val !== null ? <span className={getCoverageClass(val as number)}>{val}%</span> : '-',
    },
    {
      key: 'total_tests',
      header: 'Tests',
      render: (_, row) => `${row.passed_tests}/${row.total_tests}`,
    },
    {
      key: 'run_at',
      header: 'Run At',
      render: (val) => new Date(val as string).toLocaleString(),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Results</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Record Test</button>
      </div>
      <div className="filters">
        <select
          className="filter-select"
          value={filters.project_id || ''}
          onChange={(e) => setFilters((prev) => ({ ...prev, project_id: e.target.value || undefined }))}
        >
          <option value="">All Projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.test_type || ''}
          onChange={(e) => setFilters((prev) => ({ ...prev, test_type: e.target.value as TestType || undefined }))}
        >
          <option value="">All Types</option>
          {TEST_TYPE_OPTIONS.map((t) => (
            <option key={t} value={t}>{t.replace('_', ' ')}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.passed === undefined ? '' : String(filters.passed)}
          onChange={(e) => setFilters((prev) => ({ ...prev, passed: e.target.value === '' ? undefined : e.target.value === 'true' }))}
        >
          <option value="">All Results</option>
          <option value="true">Passed</option>
          <option value="false">Failed</option>
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : (
          <DataTable
            data={testResults}
            columns={columns}
            actions={(row) => (
              <button className="btn btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
            )}
          />
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Record Test Result</h3>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Project</label>
                <select className="form-select" value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value, component_id: undefined })}>
                  <option value="">Select project</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Component</label>
                <select className="form-select" value={form.component_id || ''} onChange={(e) => setForm({ ...form, component_id: e.target.value || undefined })}>
                  <option value="">Select component (optional)</option>
                  {filteredComponents.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Test Type</label>
                <select className="form-select" value={form.test_type} onChange={(e) => setForm({ ...form, test_type: e.target.value as TestType })}>
                  {TEST_TYPE_OPTIONS.map((t) => (
                    <option key={t} value={t}>{t.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Total Tests</label>
                <input type="number" className="form-input" min="0" value={form.total_tests} onChange={(e) => setForm({ ...form, total_tests: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Passed Tests</label>
                <input type="number" className="form-input" min="0" value={form.passed_tests} onChange={(e) => setForm({ ...form, passed_tests: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Coverage %</label>
                <input type="number" className="form-input" min="0" max="100" step="0.1" value={form.coverage_percent || ''} onChange={(e) => setForm({ ...form, coverage_percent: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Duration (seconds)</label>
                <input type="number" className="form-input" min="0" value={form.duration_seconds || ''} onChange={(e) => setForm({ ...form, duration_seconds: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Error Log</label>
                <textarea className="form-textarea" value={form.error_log || ''} onChange={(e) => setForm({ ...form, error_log: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !form.project_id}>
                {saving ? 'Recording...' : 'Record'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}