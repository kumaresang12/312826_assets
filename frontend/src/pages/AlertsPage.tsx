import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { get_alerts, acknowledge_alert } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { ALERT_TYPE_OPTIONS, ALERT_STATUS_OPTIONS } from '../types';
import type { AlertResponse, AlertListParams } from '../types';
export default function AlertsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [alerts, setAlerts] = useState<AlertResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [acknowledging, setAcknowledging] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);
  const [filters, setFilters] = useState<AlertListParams>({
    student_id: searchParams.get('student_id') || undefined,
    type: searchParams.get('type') ? [searchParams.get('type')!] : undefined,
    status: searchParams.get('status') ? [searchParams.get('status')!] : undefined,
    page: page,
    page_size: 20
  });
  const loadAlerts = async (params: AlertListParams) => {
    setLoading(true);
    setError(null);
    try {
      const resp = await get_alerts(params);
      setAlerts(resp.items);
      setTotal(resp.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadAlerts(filters);
  }, [filters]);
  const handleAcknowledge = async (id: string) => {
    setAcknowledging(id);
    try {
      await acknowledge_alert(id);
      setToast('Alert acknowledged');
      loadAlerts(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setAcknowledging(null);
    }
  };
  const columns: Column<AlertResponse>[] = [
    { key: 'id', header: 'ID' },
    { key: 'student_id', header: 'Student ID', render: (_, row) => <button className="link" onClick={() => navigate('/students/' + row.student_id)}>{row.student_id}</button> },
    { key: 'type', header: 'Type' },
    { key: 'message', header: 'Message' },
    { key: 'status', header: 'Status' },
    { key: 'created_at', header: 'Created At', render: (v) => new Date(String(v)).toLocaleString() },
    { key: 'acknowledged_at', header: 'Acknowledged At', render: (v) => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => row.status === 'active' ? <button onClick={() => handleAcknowledge(row.id)} disabled={acknowledging === row.id}>{acknowledging === row.id ? 'Processing...' : 'Acknowledge'}</button> : null }
  ];
  return (
    <div className="page">
      <div className="page-header">
        <h1>Alerts</h1>
      </div>
      <div className="filters">
        <input placeholder="Student ID" value={filters.student_id || ''} onChange={(e) => setFilters({ ...filters, student_id: e.target.value || undefined, page: 1 })} />
        <select value={filters.type?.[0] || ''} onChange={(e) => setFilters({ ...filters, type: e.target.value ? [e.target.value] : undefined, page: 1 })}>
          <option value="">All Types</option>
          {ALERT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={filters.status?.[0] || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value ? [e.target.value] : undefined, page: 1 })}>
          <option value="">All Statuses</option>
          {ALERT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {loading && <div className="loading">Loading alerts...</div>}
      {error && <div className="error">{error}</div>}
      {!loading && !error && alerts.length === 0 && <div className="empty">No alerts found.</div>}
      {!loading && !error && alerts.length > 0 && (
        <>
          <DataTable<AlertResponse> data={alerts} columns={columns} />
          <div className="pagination">
            <button onClick={() => setFilters({ ...filters, page: Math.max(1, page - 1) })} disabled={page === 1}>Previous</button>
            <span>Page {page} of {Math.ceil(total / (filters.page_size || 20))}</span>
            <button onClick={() => setFilters({ ...filters, page: page + 1 })} disabled={page >= Math.ceil(total / (filters.page_size || 20))}>Next</button>
          </div>
        </>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}