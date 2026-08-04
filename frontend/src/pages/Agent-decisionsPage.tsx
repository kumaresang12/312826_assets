import { useState, useEffect } from 'react';
import { get_agent_decisions } from '../api-client';
import DataTable, { type Column } from '../components/DataTable';
import type { AgentDecisionResponse, AgentDecisionListParams } from '../types';
import { AGENT_TYPE_OPTIONS } from '../types';

function AuditPage() {
  const [decisions, setDecisions] = useState<AgentDecisionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<AgentDecisionListParams>({});

  useEffect(() => {
    loadDecisions();
  }, [filters]);

  const loadDecisions = async () => {
    try {
      setLoading(true);
      const result = await get_agent_decisions(filters);
      setDecisions(result.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = () => {
    const csvContent = [
      ['Agent Type', 'Decision Type', 'Incident ID', 'Confidence Score', 'Execution Time (ms)', 'Created At'].join(','),
      ...decisions.map(d => [
        d.agent_type,
        d.decision_type,
        d.incident_id || '',
        d.confidence_score,
        d.execution_time_ms,
        d.created_at
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `agent-decisions-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const columns: Column<AgentDecisionResponse>[] = [
    {
      key: 'agent_type',
      header: 'Agent Type',
      render: (value) => <span className={`pill pill-${value}`}>{String(value)}</span>
    },
    { key: 'decision_type', header: 'Decision Type' },
    { key: 'incident_id', header: 'Incident ID' },
    {
      key: 'confidence_score',
      header: 'Confidence',
      render: (value) => `${(Number(value) * 100).toFixed(1)}%`
    },
    {
      key: 'execution_time_ms',
      header: 'Exec Time (ms)',
      render: (value) => Number(value).toLocaleString()
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    }
  ];

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Agent Decision Audit Trail</h2>
          <button onClick={handleExport} className="button button-secondary">
            Export CSV
          </button>
        </div>

        <div className="filters-bar">
          <div className="filter-group">
            <label className="filter-label">Agent Type</label>
            <select
              value={filters.agent_type || ''}
              onChange={(e) => setFilters({ ...filters, agent_type: e.target.value as any || undefined })}
              className="select"
            >
              <option value="">All</option>
              {AGENT_TYPE_OPTIONS.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">From Date</label>
            <input
              type="datetime-local"
              value={filters.from_date || ''}
              onChange={(e) => setFilters({ ...filters, from_date: e.target.value || undefined })}
              className="input"
            />
          </div>

          <div className="filter-group">
            <label className="filter-label">To Date</label>
            <input
              type="datetime-local"
              value={filters.to_date || ''}
              onChange={(e) => setFilters({ ...filters, to_date: e.target.value || undefined })}
              className="input"
            />
          </div>
        </div>

        <DataTable
          data={decisions}
          columns={columns}
          loading={loading}
          emptyMessage="No agent decisions found"
        />
      </div>

      {error && (
        <div className="toast toast-error">
          {error}
        </div>
      )}
    </div>
  );
}

export default AuditPage;