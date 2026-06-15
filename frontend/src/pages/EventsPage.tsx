import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_events } from '../api-client';
import type { EventResponse, EventListParams } from '../types';
import { EVENT_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function EventsPage() {
  const navigate = useNavigate();
  const [events, setEvents] = useState<EventResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<EventListParams>({ page: 1, page_size: 20 });
  const [toast, setToast] = useState<string | null>(null);
  const loadEvents = async (params: EventListParams) => {
    setLoading(true);
    try {
      const res = await list_events(params);
      setEvents(res.items);
      setTotal(res.total);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadEvents(filters); }, [filters]);
  const columns: Column<EventResponse>[] = [
    { key: 'event_type', header: 'Type', render: v => <span className="tag">{String(v)}</span> },
    { key: 'source_id', header: 'Source', render: v => v ? String(v).slice(0, 8) : '-' },
    { key: 'created_at', header: 'Time', render: v => new Date(String(v)).toLocaleString() }
  ];
  return (
    <>
      <div className="page-header">
        <div><h1 className="page-title">Events</h1><p className="page-subtitle">System event log</p></div>
      </div>
      <div className="filters">
        <div className="filter-group"><label className="filter-label">Type</label><select className="filter-input" value={filters.event_type || ''} onChange={e => setFilters(f => ({ ...f, event_type: e.target.value as EventListParams['event_type'], page: 1 }))}><option value="">All</option>{EVENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Source ID</label><input className="filter-input" placeholder="Filter by source" onChange={e => setFilters(f => ({ ...f, source_id: e.target.value, page: 1 }))} /></div>
      </div>
      <div className="card">
        <DataTable data={events} columns={columns} loading={loading} onRowClick={row => navigate(`/events/${row.id}`)} emptyMessage="No events found" />
        {total > 0 && <div className="pagination"><div className="pagination-info">Showing {events.length} of {total}</div><div className="pagination-controls"><button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button><button className="pagination-btn" disabled={events.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button></div></div>}
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </>
  );
}