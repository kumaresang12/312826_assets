import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import DataTable, { type Column } from '../components/DataTable'
import { get_executions, get_tests, get_components } from '../api-client'
import type { Execution, ExecutionListParams, Test, Component } from '../types'
import { EXECUTION_STATUS_OPTIONS } from '../types'

export default function ExecutionsPage() {
  const [executions, setExecutions] = useState<Execution[]>([]);
  const [tests, setTests] = useState<Test[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ExecutionListParams>({});
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const params: ExecutionListParams = {};
    if (searchParams.get('test_id')) params.test_id = searchParams.get('test_id')!;
    if (searchParams.get('component_id')) params.component_id = searchParams.get('component_id')!;
    if (searchParams.get('status')) params.status = searchParams.get('status') as any;
    if (searchParams.get('date_from')) params.date_from = searchParams.get('date_from')!;
    if (searchParams.get('date_to')) params.date_to = searchParams.get('date_to')!;
    setFilters(params);
  }, [searchParams]);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [executionsResponse, testsResponse, componentsResponse] = await Promise.all([
          get_executions(filters),
          get_tests({ page_size: 1000 }),
          get_components({ page_size: 1000 }),
        ]);
        setExecutions(executionsResponse.data);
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

  const handleFilterChange = (key: keyof ExecutionListParams, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value === '' ? undefined : value }));
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'queued': return 'badge-gray';
      case 'running': return 'badge-yellow';
      case 'passed': return 'badge-green';
      case 'failed': return 'badge-red';
      case 'error': return 'badge-orange';
      case 'timeout': return 'badge-purple';
      default: return 'badge-gray';
    }
  };

  const getTestName = (testId: string) => {
    const test = tests.find(t => t.id === testId);
    return test ? test.name : testId;
  };

  const formatDuration = (ms: number | null) => {
    if (!ms) return '-';
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  };

  const columns: Column<Execution>[] = [
    {
      key: 'test_id',
      header: 'Test',
      render: (value) => getTestName(String(value))
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`badge ${getStatusBadgeClass(String(value))}`}>{value}</span>
    },
    {
      key: 'started_at',
      header: 'Started',
      render: (value) => new Date(String(value)).toLocaleString()
    },
    {
      key: 'duration_ms',
      header: 'Duration',
      render: (value) => formatDuration(Number(value))
    },
    {
      key: 'coverage_percentage',
      header: 'Coverage',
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
      key: 'assertions_passed',
      header: 'Passed',
      render: (value) => value !== null ? String(value) : '-'
    },
    {
      key: 'assertions_failed',
      header: 'Failed',
      render: (value) => value !== null ? String(value) : '-'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/executions/${row.id}`)}>
            Details
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Executions</h1>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Test</label>
          <select className="select" value={filters.test_id || ''} onChange={(e) => handleFilterChange('test_id', e.target.value || undefined)}>
            <option value="">All Tests</option>
            {tests.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value || undefined)}>
            <option value="">All Statuses</option>
            {EXECUTION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Date From</label>
          <input
            type="date"
            className="input"
            value={filters.date_from || ''}
            onChange={(e) => handleFilterChange('date_from', e.target.value || undefined)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input
            type="date"
            className="input"
            value={filters.date_to || ''}
            onChange={(e) => handleFilterChange('date_to', e.target.value || undefined)}
          />
        </div>
      </div>

      <div className="card">
        <div className="card-content">
          {loading ? (
            <div className="loading">Loading executions...</div>
          ) : error ? (
            <div className="error">Error: {error}</div>
          ) : (
            <DataTable data={executions} columns={columns} />
          )}
        </div>
      </div>
    </div>
  );
}