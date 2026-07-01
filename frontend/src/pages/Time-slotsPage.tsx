import React, { useState, useEffect } from 'react';
import { list_time_slots } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { TimeSlotResponse, TimeSlotsListParams } from '../types';
import { TIME_SLOT_STATUS_OPTIONS } from '../types';
export default function TimeSlotsPage() {
  const [slots, setSlots] = useState<TimeSlotResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const today = new Date().toISOString().split('T')[0];
  const [filters, setFilters] = useState<TimeSlotsListParams>({ date: today });
  const loadData = async (params: TimeSlotsListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_time_slots(params);
      setSlots(res.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  const formatDateTime = (d: string) => {
    const date = new Date(d);
    return date.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };
  const statusPillClass = (status: string) => {
    switch (status) {
      case 'available': return 'pill-green';
      case 'limited': return 'pill-yellow';
      case 'full': return 'pill-red';
      default: return 'pill-gray';
    }
  };
  const columns: Column<TimeSlotResponse>[] = [
    { key: 'date', header: 'Date' },
    { key: 'slot_time', header: 'Time', render: v => formatDateTime(v as string) },
    { key: 'capacity', header: 'Capacity' },
    { key: 'booked_count', header: 'Booked' },
    { key: 'availability_percentage', header: 'Availability', render: v => `${(v as number).toFixed(1)}%` },
    { key: 'is_surge_pricing', header: 'Surge', render: v => v ? '✓' : '—' },
    { key: 'surge_multiplier', header: 'Multiplier', render: v => `${(v as number).toFixed(2)}x` },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusPillClass(v as string)}`}>{v}</span> }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Time Slots</h1>
        <button className="btn btn-secondary" onClick={() => loadData(filters)}>🔄 Refresh</button>
      </div>
      <div className="filters-bar">
        <input
          type="date"
          className="input"
          value={filters.date}
          onChange={e => setFilters({ ...filters, date: e.target.value })}
        />
      </div>
      <div className="card">
        <div className="card-body">
          {loading ? (
            <div className="loading"><div className="spinner"></div>Loading...</div>
          ) : error ? (
            <div className="error">{error}</div>
          ) : (
            <DataTable data={slots} columns={columns} keyField="id" />
          )}
        </div>
      </div>
    </div>
  );
}