import { useEffect, useState } from 'react'
import { list_events } from '../api-client'
import type { EventResponse, EventListParams, EventType, EventSeverity } from '../types'
import { EVENT_TYPE_OPTIONS, EVENT_SEVERITY_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'
export default function EventsPage() {
  const [events, setEvents] = useState<EventResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<EventListParams>({})
  const loadData = async (params: EventListParams) => {
    setLoading(true)
    try {
      const res = await list_events(params)
      setEvents(res.items)
    } catch (e) { setError((e as Error).message) }
    finally { setLoading(false) }
  }
  useEffect(() => { loadData(filters) }, [filters])
  const columns: Column<EventResponse>[] = [
    { key: 'event_type', header: 'Type' },
    { key: 'severity', header: 'Severity', render: (v) => <span className={`severity-badge severity-${v}`}>{String(v)}</span> },
    { key: 'message', header: 'Message' },
    { key: 'timestamp', header: 'Time', render: (v) => new Date(String(v)).toLocaleString() }
  ]
  return (
    <div className="page">
      <div className="page-header"><h1>Events</h1></div>
      <div className="filter-bar">
        <select value={filters.event_type || ''} onChange={e => setFilters({ ...filters, event_type: (e.target.value || undefined) as EventType | undefined })}>
          <option value="">All Types</option>
          {EVENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={filters.severity || ''} onChange={e => setFilters({ ...filters, severity: (e.target.value || undefined) as EventSeverity | undefined })}>
          <option value="">All Severities</option>
          {EVENT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {loading ? <div className="loading">Loading...</div> : error ? <div className="error-message">{error}</div> : events.length === 0 ? <div className="empty-state">No events found.</div> : <DataTable data={events} columns={columns} />}
    </div>
  )
}