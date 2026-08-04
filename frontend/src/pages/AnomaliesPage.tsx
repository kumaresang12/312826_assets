import { useState, useEffect } from 'react';
import { get_anomalies, acknowledge_anomaly } from '../api-client';
import DataTable, { type Column } from '../components/DataTable';
import type { AnomalyResponse, AnomalyListParams } from '../types';
import { SEVERITY_OPTIONS, ANOMALY_STATUS_OPTIONS } from '../types';

function AnomaliesPage() {
  const [anomalies, setAnomalies] = useState<AnomalyResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [acknowledging, setAcknowledging] = useState<string | null>(null);
  const [filters, setFilters] = useState<AnomalyListParams>({});

  useEffect(() => {
    loadAnomalies();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadAnomalies = async () => {
    try {
      setLoading(true);
      const result = await get_anomalies(filters);
      setAnomalies(result.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleAcknowledge = async (id: string) => {
    try {
      setAcknowledging(id);
      const updatedAnomaly = await acknowledge_anomaly(id);
      setAnomalies(prev => prev.map(anomaly => anomaly.id === id ? updatedAnomaly : anomaly));
      setToast('Anomaly acknowledged successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setAcknowledging(null);
    }
  };

  const handleRefresh = async () => {
    await loadAnomalies();
  };

  const columns: Column<AnomalyResponse>[] = [
    { key: 'system_id', header: 'System ID' },
    { key: 'metric_name', header: 'Metric' },
    {
      key: 'current_value',
      header: 'Current Value',
      render: (value) => Number(value).toFixed(2)
    },
    {
      key: 'deviation',
      header: 'Deviation',
      render: (value) => `${(Number(value) * 100).toFixed(1)}%`
    },
    {
      key: 'severity',
      header: 'Severity',
      render: (value) => <span className={`pill pill-${value}`}>{value}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`pill pill-${value}`}>{value}</span>
    },
    {
      key: 'detected_at',
      header: 'Detected',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        row.status === 'active' ? (
          <button
            onClick={() => handleAcknowledge(row.id)}
            disabled={acknowledging === row.id}
            className="button button-warning"
          >
            {acknowledging === row.id ? 'Acknowledging...' : 'Acknowledge'}
          </button>
        ) : null
      )
    }
  ];

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Anomaly Alerts</h2>
          <button onClick={handleRefresh} className="button button-secondary">
            Refresh
          </button>
        </div>

        <div className="filters-bar">
          <div className="filter-group">
            <label className="filter-label">System ID</label>
            <input
              type="text"
              value={filters.system_id || ''}
              onChange={(e) => setFilters({ ...filters, system_id: e.target.value || undefined })}
              className="input"
              placeholder="System ID"
            />
          </div>

          <div className="filter-group">
            <label className="filter-label">Severity</label>
            <select
              value={filters.severity || ''}
              onChange={(e) => setFilters({ ...filters, severity: e.target.value as any || undefined })}
              className="select"
            >
              <option value="">All</option>
              {SEVERITY_OPTIONS.map(severity => (
                <option key={severity} value={severity}>{severity}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              value={filters.status || ''}
              onChange={(e) => setFilters({ ...filters, status: e.target.value as any || undefined })}
              className="select"
            >
              <option value="">All</option>
              {ANOMALY_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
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
          data={anomalies}
          columns={columns}
          loading={loading}
          emptyMessage="No anomalies found"
        />
      </div>

      {toast && (
        <div className={`toast ${error ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}

export default AnomaliesPage;