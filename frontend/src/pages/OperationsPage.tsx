import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_operations } from '../api-client';
import type { OperationResponse, OperationListParams } from '../types';
import { OPERATION_TYPE_OPTIONS, OPERATION_STATUS_OPTIONS } from '../types';

export default function OperationsPage() {
  const [operations, setOperations] = useState<OperationResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<OperationListParams>({});

  const loadOperations = async (params: OperationListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_operations(params);
      setOperations(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOperations(filters);
  }, [filters]);

  const columns: Column<OperationResponse>[] = [
    { key: 'operation_type', header: 'Operation Type' },
    { key: 'entity_type', header: 'Entity Type' },
    {
      key: 'status',
      header: 'Status',
      render: (status) => (
        <span className={`pill pill-${status}`}>{String(status)}</span>
      )
    },
    {
      key: 'execution_time_ms',
      header: 'Execution Time',
      render: (time) => `${time}ms`
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (date) => new Date(String(date)).toLocaleString()
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Operations</h1>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Operation Type</label>
          <select
            className="select"
            value={filters.operation_type || ''}
            onChange={(e) => setFilters({ ...filters, operation_type: e.target.value as any || undefined })}
          >
            <option value="">All Types</option>
            {OPERATION_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any || undefined })}
          >
            <option value="">All Statuses</option>
            {OPERATION_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable
        data={operations}
        columns={columns}
        loading={loading}
        error={error || undefined}
        emptyMessage="No operations found"
      />
    </div>
  );
}