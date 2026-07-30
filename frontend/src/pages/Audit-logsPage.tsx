import { useState, useEffect } from 'react';
import { list_audit_logs } from '../api-client';
import type { AuditLogResponse, AuditLogListParams } from '../types';
import { ACTION_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<AuditLogListParams>({ page: 1, page_size: 20 });
  const [entityIdInput, setEntityIdInput] = useState('');
  const [actionInput, setActionInput] = useState('');
  const [dateFromInput, setDateFromInput] = useState('');
  const [dateToInput, setDateToInput] = useState('');

  const loadLogs = async (params: AuditLogListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_audit_logs(params);
      setLogs(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs(filters);
  }, [filters]);

  const applyFilters = () => {
    setFilters({
      page: 1,
      page_size: 20,
      entity_id: entityIdInput || undefined,
      action: (actionInput as AuditLogListParams['action']) || undefined,
      date_from: dateFromInput || undefined,
      date_to: dateToInput || undefined,
    });
  };

  const clearFilters = () => {
    setEntityIdInput('');
    setActionInput('');
    setDateFromInput('');
    setDateToInput('');
    setFilters({ page: 1, page_size: 20 });
  };

  const getActionPillClass = (action: string) => {
    switch (action) {
      case 'CREATE': return 'pill pill-create';
      case 'UPDATE': return 'pill pill-update';
      case 'DELETE': return 'pill pill-delete';
      case 'IMPORT': return 'pill pill-import';
      default: return 'pill';
    }
  };

  const columns: Column<AuditLogResponse>[] = [
    { key: 'performed_at', header: 'Date/Time', render: v => new Date(String(v)).toLocaleString() },
    { key: 'action', header: 'Action', render: v => <span className={getActionPillClass(String(v))}>{String(v)}</span> },
    { key: 'entity_id', header: 'Entity ID', render: v => <span className="mono" style={{ fontSize: '0.75rem' }}>{String(v).substring(0, 8)}...</span> },
    { key: 'changes', header: 'Changes', render: v => <pre style={{ fontSize: '0.7rem', maxWidth: 300, overflow: 'auto', margin: 0 }}>{JSON.stringify(v, null, 1)}</pre> },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Audit Logs</h1>
      </div>
      <div className="card">
        <div className="filters-bar">
          <div className="filter-group">
            <label className="filter-label">Entity ID</label>
            <input className="input" type="text" placeholder="UUID..." value={entityIdInput} onChange={e => setEntityIdInput(e.target.value)} style={{ width: 200 }} />
          </div>
          <div className="filter-group">
            <label className="filter-label">Action</label>
            <select className="select" value={actionInput} onChange={e => setActionInput(e.target.value)}>
              <option value="">All</option>
              {ACTION_OPTIONS.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Date From</label>
            <input className="input" type="date" value={dateFromInput} onChange={e => setDateFromInput(e.target.value)} />
          </div>
          <div className="filter-group">
            <label className="filter-label">Date To</label>
            <input className="input" type="date" value={dateToInput} onChange={e => setDateToInput(e.target.value)} />
          </div>
          <div className="filter-group" style={{ alignSelf: 'flex-end' }}>
            <button className="btn btn-primary" onClick={applyFilters}>Apply Filters</button>
          </div>
          <div className="filter-group" style={{ alignSelf: 'flex-end' }}>
            <button className="btn btn-secondary" onClick={clearFilters}>Clear</button>
          </div>
        </div>
        {loading ? (
          <div className="loading">Loading audit logs...</div>
        ) : error ? (
          <div style={{ color: 'var(--color-danger)', padding: '1rem' }}>Error: {error}</div>
        ) : logs.length === 0 ? (
          <div className="empty-state"><p>No audit logs found</p></div>
        ) : (
          <>
            <DataTable data={logs} columns={columns} />
            <div className="pagination">
              <div className="pagination-info">Showing {logs.length} of {total} entries</div>
              <div className="pagination-btns">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <span style={{ padding: '0 0.5rem' }}>Page {filters.page} of {totalPages}</span>
                <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}