import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_requests, bulk_update_requests, export_requests, get_users } from '../api-client';
import type { Request, RequestListParams, User } from '../types';
import { REQUEST_STATUS_OPTIONS, PRIORITY_OPTIONS, CATEGORY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function RequestsPage() {
  const [requests, setRequests] = useState<Request[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<RequestListParams>({});
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [sortBy, setSortBy] = useState<string>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [agents, setAgents] = useState<User[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [bulkAction, setBulkAction] = useState('');
  const [exporting, setExporting] = useState(false);
  const navigate = useNavigate();
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await get_requests({ ...filters, sort_by: sortBy as RequestListParams['sort_by'], order: sortOrder, page, page_size: pageSize });
      setRequests(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadAgents = async () => {
    try {
      const res = await get_users({ role: 'agent', page_size: 100 });
      setAgents(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => { loadData(); }, [filters, page, pageSize, sortBy, sortOrder]);
  useEffect(() => { loadAgents(); }, []);
  const handleSort = (key: string) => {
    if (sortBy === key) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(key);
      setSortOrder('desc');
    }
  };
  const handleSelectAll = () => {
    if (selectedIds.length === requests.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(requests.map(r => r.id));
    }
  };
  const handleSelectRow = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };
  const handleBulkAction = async () => {
    if (!bulkAction || selectedIds.length === 0) return;
    try {
      const [type, value] = bulkAction.split(':');
      const data: { request_ids: string[]; status?: Request['status']; priority?: Request['priority']; assignee_id?: string } = { request_ids: selectedIds };
      if (type === 'status') data.status = value as Request['status'];
      if (type === 'priority') data.priority = value as Request['priority'];
      if (type === 'assign') data.assignee_id = value;
      await bulk_update_requests(data);
      setToast(`Updated ${selectedIds.length} requests`);
      setSelectedIds([]);
      setBulkAction('');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await export_requests({ status: filters.status?.[0], priority: filters.priority?.[0], category: filters.category?.[0], date_from: filters.date_from, date_to: filters.date_to });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'requests.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setExporting(false);
    }
  };
  const clearFilters = () => {
    setFilters({});
    setPage(1);
  };
  const handleFilterChange = (key: 'status' | 'priority' | 'category', value: string) => {
    const current = filters[key] || [];
    const updated = current.includes(value) ? current.filter(v => v !== value) : [...current, value];
    setFilters({ ...filters, [key]: updated.length ? updated : undefined });
  };
  const columns: Column<Request>[] = [
    { key: 'checkbox', header: '' },
    { key: 'ticket_id', header: 'Ticket ID', sortable: true },
    { key: 'title', header: 'Title', sortable: true, render: v => <span style={{ maxWidth: 200, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{String(v)}</span> },
    { key: 'requester_name', header: 'Requester' },
    { key: 'category', header: 'Category', render: v => String(v).replace('_', ' ') },
    { key: 'priority', header: 'Priority', sortable: true, render: v => <span className={`badge priority-${v}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', sortable: true, render: v => <span className={`badge status-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'assignee_name', header: 'Assignee', render: v => v || '-' },
    { key: 'created_at', header: 'Created', sortable: true, render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'due_date', header: 'Due Date', sortable: true, render: v => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'sla_status', header: 'SLA', render: v => <span className={`sla-${v}`}>●</span> }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">All Requests</h1>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn btn-secondary" onClick={handleExport} disabled={exporting}>{exporting ? 'Exporting...' : 'Export CSV'}</button>
          <button className="btn btn-primary" onClick={() => navigate('/requests/new')}>New Request</button>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Search (min 3 chars)..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value.length >= 3 ? e.target.value : undefined })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {REQUEST_STATUS_OPTIONS.map(s => (
              <label key={s} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, cursor: 'pointer' }}>
                <input type="checkbox" checked={filters.status?.includes(s) || false} onChange={() => handleFilterChange('status', s)} />
                {s.replace('_', ' ')}
              </label>
            ))}
          </div>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <div style={{ display: 'flex', gap: 4 }}>
            {PRIORITY_OPTIONS.map(p => (
              <label key={p} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, cursor: 'pointer' }}>
                <input type="checkbox" checked={filters.priority?.includes(p) || false} onChange={() => handleFilterChange('priority', p)} />
                {p}
              </label>
            ))}
          </div>
        </div>
        <div className="filter-group">
          <label className="filter-label">Category</label>
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {CATEGORY_OPTIONS.map(c => (
              <label key={c} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, cursor: 'pointer' }}>
                <input type="checkbox" checked={filters.category?.includes(c) || false} onChange={() => handleFilterChange('category', c)} />
                {c.replace('_', ' ')}
              </label>
            ))}
          </div>
        </div>
        <div className="filter-group">
          <label className="filter-label">Date From</label>
          <input type="date" className="filter-input" value={filters.date_from || ''} onChange={e => setFilters({ ...filters, date_from: e.target.value || undefined })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input type="date" className="filter-input" value={filters.date_to || ''} onChange={e => setFilters({ ...filters, date_to: e.target.value || undefined })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Assignee</label>
          <select className="filter-input" value={filters.assignee_id || ''} onChange={e => setFilters({ ...filters, assignee_id: e.target.value || undefined })}>
            <option value="">All</option>
            {agents.map(a => <option key={a.id} value={a.id}>{a.full_name}</option>)}
          </select>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={clearFilters}>Clear Filters</button>
      </div>
      {selectedIds.length > 0 && (
        <div style={{ display: 'flex', gap: 12, marginBottom: 16, padding: 12, background: 'var(--gray-100)', borderRadius: 'var(--radius)', alignItems: 'center' }}>
          <span>{selectedIds.length} selected</span>
          <select className="filter-input" value={bulkAction} onChange={e => setBulkAction(e.target.value)} style={{ minWidth: 200 }}>
            <option value="">Select action...</option>
            <optgroup label="Change Status">
              {REQUEST_STATUS_OPTIONS.map(s => <option key={s} value={`status:${s}`}>{s.replace('_', ' ')}</option>)}
            </optgroup>
            <optgroup label="Change Priority">
              {PRIORITY_OPTIONS.map(p => <option key={p} value={`priority:${p}`}>{p}</option>)}
            </optgroup>
            <optgroup label="Assign to">
              {agents.map(a => <option key={a.id} value={`assign:${a.id}`}>{a.full_name}</option>)}
            </optgroup>
          </select>
          <button className="btn btn-primary btn-sm" onClick={handleBulkAction} disabled={!bulkAction}>Apply</button>
        </div>
      )}
      <div className="card">
        <DataTable data={requests} columns={columns} loading={loading} sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} onRowClick={r => navigate(`/requests/${r.id}`)} selectedIds={selectedIds} onSelectAll={handleSelectAll} onSelectRow={handleSelectRow} idKey="id" />
        <div className="pagination">
          <span className="pagination-info">Showing {requests.length} of {total}</span>
          <div className="pagination-controls">
            <select className="filter-input" value={pageSize} onChange={e => { setPageSize(Number(e.target.value)); setPage(1); }}>
              <option value={10}>10 / page</option>
              <option value={20}>20 / page</option>
              <option value={50}>50 / page</option>
            </select>
            <button className="pagination-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <span>Page {page}</span>
            <button className="pagination-btn" disabled={requests.length < pageSize} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}