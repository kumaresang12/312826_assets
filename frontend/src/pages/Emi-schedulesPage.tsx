import { useEffect, useState } from 'react';
import { list_emi_schedules } from '../api-client';
import type { EMIScheduleResponse, EMIScheduleListParams } from '../types';
import DataTable from '../components/DataTable';

export default function EmiSchedulesPage() {
  const [schedules, setSchedules] = useState<EMIScheduleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<EMIScheduleListParams>({});

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await list_emi_schedules(filters);
      setSchedules(data.items || []);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [filters]);

  const columns = [
    { key: 'id' as keyof EMIScheduleResponse, header: 'ID' },
    { key: 'loan_id' as keyof EMIScheduleResponse, header: 'Loan ID' },
    { key: 'emi_number' as keyof EMIScheduleResponse, header: 'EMI #' },
    { key: 'due_date' as keyof EMIScheduleResponse, header: 'Due Date' },
    { key: 'emi_amount' as keyof EMIScheduleResponse, header: 'Amount' },
    { key: 'status' as keyof EMIScheduleResponse, header: 'Status' },
  ];

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;

  return (
    <div className="page">
      <div className="page-header">
        <h1>EMI Schedules</h1>
      </div>
      <div className="filters">
        <input placeholder="Loan ID" value={filters.loan_id || ''} onChange={e => setFilters({ ...filters, loan_id: e.target.value })} />
        <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as EMIScheduleListParams['status'] || undefined })}>
          <option value="">All Status</option>
          <option value="PENDING">PENDING</option>
          <option value="SCHEDULED">SCHEDULED</option>
          <option value="PAID">PAID</option>
          <option value="OVERDUE">OVERDUE</option>
          <option value="WAIVED">WAIVED</option>
          <option value="PROCESSING">PROCESSING</option>
          <option value="FAILED">FAILED</option>
        </select>
      </div>
      {schedules.length === 0 ? <p>No EMI schedules found.</p> : (
        <DataTable data={schedules} columns={columns} />
      )}
    </div>
  );
}