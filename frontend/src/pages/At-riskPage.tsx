import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_at_risk_employees } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { AtRiskEmployee, AtRiskListParams } from '../types';

export default function AtRiskPage() {
  const navigate = useNavigate();
  const [atRisk, setAtRisk] = useState<AtRiskEmployee[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<AtRiskListParams>({ page: 1, page_size: 20 });

  const loadData = async (params: AtRiskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_at_risk_employees(params);
      setAtRisk(data.items);
      setTotal(data.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(filters); }, [filters]);

  const getDaysClass = (days: number) => {
    if (days > 7) return 'days-green';
    if (days >= 3) return 'days-yellow';
    return 'days-red';
  };

  const columns: Column<AtRiskEmployee>[] = [
    { key: 'employee_number', header: 'ID' },
    { key: 'full_name', header: 'Name' },
    { key: 'department', header: 'Department', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'start_date', header: 'Start Date' },
    { key: 'days_until_start', header: 'Days Left', render: (v) => <span className={getDaysClass(Number(v))}>{v} days</span> },
    { key: 'risk_reason', header: 'Risk Reason' },
    { key: 'current_gate', header: 'Current Gate', render: (v) => `Gate ${v}` },
    { key: 'blocked_tasks_count', header: 'Blocked Tasks' }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">At-Risk Employees</h1>
        <button className="btn btn-secondary" onClick={() => loadData(filters)}>↻ Refresh</button>
      </div>
      <div className="card">
        {error && <div className="error">{error}</div>}
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable data={atRisk} columns={columns} onRowClick={(row) => navigate(`/employees/${row.id}`)} keyExtractor={(row) => row.id} rowClassName={() => 'at-risk-row'} />
            <div className="pagination">
              <div className="pagination-info">Showing {atRisk.length} of {total}</div>
              <div className="pagination-controls">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={atRisk.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}