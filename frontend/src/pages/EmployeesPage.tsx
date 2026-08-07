import { useState, useEffect } from 'react';
import { list_employees } from '../api-client';
import type { EmployeeResponse, EmployeeListParams } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function EmployeesPage() {
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<EmployeeListParams>({});
  const [total, setTotal] = useState(0);
  useEffect(() => {
    loadData();
  }, [filters]);
  const loadData = async () => {
    setLoading(true);
    try {
      const data = await list_employees(filters);
      setEmployees(data.items);
      setTotal(data.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const columns: Column<EmployeeResponse>[] = [
    { key: 'employee_number', header: 'Employee #' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'department', header: 'Department' },
    { key: 'is_active', header: 'Status', render: (v) => <span className={`pill ${v ? 'pill-green' : 'pill-gray'}`}>{v ? 'Active' : 'Inactive'}</span> }
  ];
  if (loading) return <div className="loading">Loading employees...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p><button className="btn btn-primary" onClick={loadData}>Retry</button></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Employees</h1>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value })} />
        <input type="text" className="filter-input" placeholder="Department" value={filters.department || ''} onChange={e => setFilters({ ...filters, department: e.target.value })} />
        <button className="btn btn-secondary" onClick={loadData}>🔄</button>
        <span style={{ marginLeft: 'auto', color: 'var(--color-text-muted)' }}>{total} employees</span>
      </div>
      <div className="card">
        <DataTable data={employees} columns={columns} keyField="id" />
      </div>
    </div>
  );
}