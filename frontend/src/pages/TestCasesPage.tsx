import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_test_cases, create_test_case, update_test_case, delete_test_case, run_test_case } from '../api-client';
import type { TestCaseResponse, TestCaseRequest, TestCaseListParams } from '../types';
import { TEST_CATEGORY_OPTIONS, TEST_STATUS_OPTIONS } from '../types';

export default function TestCasesPage() {
  const navigate = useNavigate();
  const [testCases, setTestCases] = useState<TestCaseResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestCaseListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingTestCase, setEditingTestCase] = useState<TestCaseResponse | null>(null);
  const [form, setForm] = useState<TestCaseRequest>({
    name: '',
    category: 'single',
    input_values: [],
    expected_output: [],
    description: ''
  });
  const [saving, setSaving] = useState(false);
  const [running, setRunning] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadTestCases = async (params: TestCaseListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_test_cases(params);
      setTestCases(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTestCases(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreate = () => {
    setEditingTestCase(null);
    setForm({
      name: '',
      category: 'single',
      input_values: [],
      expected_output: [],
      description: ''
    });
    setShowModal(true);
  };

  const handleEdit = (testCase: TestCaseResponse) => {
    setEditingTestCase(testCase);
    setForm({
      name: testCase.name,
      category: testCase.category,
      input_values: testCase.input_values,
      expected_output: testCase.expected_output,
      description: testCase.description || ''
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const data = {
        ...form,
        input_values: typeof form.input_values === 'string' 
          ? (form.input_values as string).split(',').map((v: string) => v.trim()).filter(Boolean)
          : form.input_values,
        expected_output: typeof form.expected_output === 'string'
          ? (form.expected_output as string).split(',').map((v: string) => v.trim()).filter(Boolean)
          : form.expected_output
      };
      
      if (editingTestCase) {
        const updated = await update_test_case(editingTestCase.id, data);
        setTestCases(prev => prev.map(item => item.id === updated.id ? updated : item));
        setToast('Test case updated successfully');
      } else {
        const created = await create_test_case(data);
        setTestCases(prev => [...prev, created]);
        setToast('Test case created successfully');
      }
      setShowModal(false);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (testCase: TestCaseResponse) => {
    if (!window.confirm('Are you sure you want to delete this test case?')) return;
    
    try {
      await delete_test_case(testCase.id);
      setTestCases(prev => prev.filter(item => item.id !== testCase.id));
      setToast('Test case deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleRun = async (testCase: TestCaseResponse) => {
    setRunning(testCase.id);
    try {
      const result = await run_test_case(testCase.id);
      setTestCases(prev => prev.map(item => 
        item.id === testCase.id 
          ? { ...item, status: result.status, last_run_at: result.executed_at }
          : item
      ));
      setToast(`Test ${result.status === 'pass' ? 'passed' : 'failed'}`);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setRunning(null);
    }
  };

  const columns: Column<TestCaseResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'category', header: 'Category' },
    {
      key: 'status',
      header: 'Status',
      render: (status) => (
        <span className={`pill pill-${status}`}>{String(status)}</span>
      )
    },
    {
      key: 'last_run_at',
      header: 'Last Run',
      render: (date) => date ? new Date(String(date)).toLocaleDateString() : 'Never'
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (date) => new Date(String(date)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            className="btn btn-sm btn-primary"
            onClick={() => navigate(`/test-cases/${row.id}`)}
          >
            Details
          </button>
          <button
            className="btn btn-sm btn-success"
            onClick={() => handleRun(row)}
            disabled={running === row.id}
          >
            {running === row.id ? 'Running...' : 'Run'}
          </button>
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => handleEdit(row)}
          >
            Edit
          </button>
          <button
            className="btn btn-sm btn-error"
            onClick={() => handleDelete(row)}
          >
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Cases</h1>
        <button className="btn btn-primary" onClick={handleCreate}>
          + Add Test Case
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any || undefined })}
          >
            <option value="">All Statuses</option>
            {TEST_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Category</label>
          <select
            className="select"
            value={filters.category || ''}
            onChange={(e) => setFilters({ ...filters, category: e.target.value as any || undefined })}
          >
            <option value="">All Categories</option>
            {TEST_CATEGORY_OPTIONS.map(category => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable
        data={testCases}
        columns={columns}
        loading={loading}
        error={error || undefined}
        emptyMessage="No test cases found"
      />

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingTestCase ? 'Edit Test Case' : 'Create Test Case'}
              </h2>
              <button
                className="btn btn-sm btn-secondary"
                onClick={() => setShowModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                    maxLength={100}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Category</label>
                  <select
                    className="form-select"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value as any })}
                    required
                  >
                    {TEST_CATEGORY_OPTIONS.map(category => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Input Values (comma-separated)</label>
                  <textarea
                    className="form-textarea"
                    value={Array.isArray(form.input_values) ? form.input_values.join(', ') : String(form.input_values)}
                    onChange={(e) => setForm({ ...form, input_values: e.target.value.split(',').map(v => v.trim()).filter(Boolean) })}
                    required
                    placeholder="1, 2, 3, 4, 5"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Expected Output (comma-separated)</label>
                  <textarea
                    className="form-textarea"
                    value={Array.isArray(form.expected_output) ? form.expected_output.join(', ') : String(form.expected_output)}
                    onChange={(e) => setForm({ ...form, expected_output: e.target.value.split(',').map(v => v.trim()).filter(Boolean) })}
                    required
                    placeholder="5, 4, 3, 2, 1"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={form.description || ''}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    maxLength={500}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={saving}
                >
                  {saving ? 'Saving...' : editingTestCase ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') || toast.includes('passed') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}