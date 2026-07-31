import { useEffect, useState } from 'react';
import { list_audit_logs, list_clients } from '../api-client';
import type { AuditLogResponse, AuditLogListParams, ClientResponse, AuditAction, AuditStatus } from '../types';
import { AUDIT_ACTION_OPTIONS, AUDIT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function AuditLogsPage() {
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState<AuditLogResponse[]>([]);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<AuditLogListParams>({ page: 1, page_size: 20 });
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [detailModal, setDetailModal] = useState<AuditLogResponse | null>(null);
  useEffect(() => {
    const loadClients = async () => {
      try {
        const res = await list_clients({ page_size: 100 });
        setClients(res.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadClients();
  }, []);
  useEffect(() => {
    loadData();
  }, [filters]);
  const loadData = async () => {
    try {
      setLoading(true);
      const res = await list_audit_logs(filters);
      setLogs(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };
  const exportCSV = () => {
    const headers = ['Timestamp', 'Client', 'Action', 'Status', 'IP Address', 'Response Time (ms)', 'Error'];
    const rows = logs.map((l) => [
      l.timestamp,
      l.client_name || '-',
      l.action,
      l.status,
      l.ip_address,
      l.response_time_ms ?? '-',
      l.error_message || '',
    ]);
    const csv = [headers, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Export complete', 'success');
  };
  const getActionPillClass = (action: string) => {
    if (action.includes('token')) return action === 'token_revoked' ? 'pill-red' : action === 'token_refreshed' ? 'pill-cyan' : 'pill-blue';
    if (action.includes('conversion')) return 'pill-green';
    if (action.includes('client')) return action === 'client_deleted' ? 'pill-red' : 'pill-purple';
    return 'pill-gray';
  };
  const columns: Column<AuditLogResponse>[] = [
    {
      key: 'timestamp',
      header: 'Timestamp',
      render: (v) => new Date(String(v)).toLocaleString(),
    },
    {
      key: 'client_name',
      header: 'Client',
      render: (v) => String(v || '-'),
    },
    {
      key: 'action',
      header: 'Action',
      render: (v) => (
        <span className={`pill ${getActionPillClass(String(v))}`}>
          {String(v).replace(/_/g, ' ')}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (v) => (
        <span className={`pill ${v === 'success' ? 'pill-green' : 'pill-red'}`}>
          {String(v)}
        </span>
      ),
    },
    { key: 'ip_address', header: 'IP Address' },
    {
      key: 'response_time_ms',
      header: 'Response Time',
      render: (v) => (v !== null && v !== undefined ? `${v}ms` : '-'),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Audit Logs</h1>
        <button className="btn btn-secondary" onClick={exportCSV}>
          📥 Export CSV
        </button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Client</label>
          <select
            value={filters.client_id || ''}
            onChange={(e) => setFilters((f) => ({ ...f, client_id: e.target.value || undefined, page: 1 }))}
          >
            <option value="">All Clients</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Action</label>
          <select
            value={filters.action || ''}
            onChange={(e) => setFilters((f) => ({ ...f, action: (e.target.value as AuditAction) || undefined, page: 1 }))}
          >
            <option value="">All Actions</option>
            {AUDIT_ACTION_OPTIONS.map((a) => (
              <option key={a} value={a}>{a.replace(/_/g, ' ')}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            value={filters.status || ''}
            onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value as AuditStatus) || undefined, page: 1 }))}
          >
            <option value="">All Statuses</option>
            {AUDIT_STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From Date</label>
          <input
            type="datetime-local"
            value={filters.from_date?.slice(0, 16) || ''}
            onChange={(e) => setFilters((f) => ({ ...f, from_date: e.target.value ? new Date(e.target.value).toISOString() : undefined, page: 1 }))}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">To Date</label>
          <input
            type="datetime-local"
            value={filters.to_date?.slice(0, 16) || ''}
            onChange={(e) => setFilters((f) => ({ ...f, to_date: e.target.value ? new Date(e.target.value).toISOString() : undefined, page: 1 }))}
          />
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner" /></div>
        ) : logs.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <div className="empty-title">No audit logs</div>
            <p className="empty-text">API activity will appear here.</p>
          </div>
        ) : (
          <>
            <DataTable
              data={logs}
              columns={columns}
              keyField="id"
              onRowClick={(row) => setDetailModal(row)}
            />
            <div className="pagination">
              <div className="pagination-info">
                Showing {(page - 1) * 20 + 1} to {Math.min(page * 20, total)} of {total}
              </div>
              <div className="pagination-controls">
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={page <= 1}
                  onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}
                >
                  Previous
                </button>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={page >= totalPages}
                  onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
      {detailModal && (
        <div className="modal-overlay" onClick={() => setDetailModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Audit Log Details</h2>
              <button className="modal-close" onClick={() => setDetailModal(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="detail-grid">
                <div className="detail-item">
                  <div className="detail-label">ID</div>
                  <div className="detail-value" style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>{detailModal.id}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Timestamp</div>
                  <div className="detail-value">{new Date(detailModal.timestamp).toLocaleString()}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Client</div>
                  <div className="detail-value">{detailModal.client_name || '-'}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Action</div>
                  <div className="detail-value">
                    <span className={`pill ${getActionPillClass(detailModal.action)}`}>
                      {detailModal.action.replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Status</div>
                  <div className="detail-value">
                    <span className={`pill ${detailModal.status === 'success' ? 'pill-green' : 'pill-red'}`}>
                      {detailModal.status}
                    </span>
                  </div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">IP Address</div>
                  <div className="detail-value">{detailModal.ip_address}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">User Agent</div>
                  <div className="detail-value" style={{ fontSize: '0.8rem', wordBreak: 'break-all' }}>
                    {detailModal.user_agent || '-'}
                  </div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Response Time</div>
                  <div className="detail-value">{detailModal.response_time_ms !== null ? `${detailModal.response_time_ms}ms` : '-'}</div>
                </div>
                {detailModal.error_message && (
                  <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                    <div className="detail-label">Error Message</div>
                    <div className="detail-value" style={{ color: 'var(--danger)' }}>{detailModal.error_message}</div>
                  </div>
                )}
                {detailModal.request_details && (
                  <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                    <div className="detail-label">Request Details</div>
                    <pre style={{ background: 'var(--bg)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontSize: '0.8rem', overflow: 'auto' }}>
                      {JSON.stringify(detailModal.request_details, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-primary" onClick={() => setDetailModal(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}