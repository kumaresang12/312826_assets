import { useState, useEffect } from 'react';
import { search_employees } from '../api-client';
import type { Employee, EmployeeSearchParams } from '../types';

export default function SearchPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useState<EmployeeSearchParams>({
    q: '',
    department: '',
    limit: 10
  });

  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (searchParams.q && searchParams.q.length >= 2) {
      if (debounce) {
        clearTimeout(debounce);
      }
      const timer = setTimeout(() => {
        searchEmployees();
      }, 500);
      setDebounce(timer);
    } else {
      setEmployees([]);
    }

    return () => {
      if (debounce) {
        clearTimeout(debounce);
      }
    };
  }, [searchParams]);

  const searchEmployees = async () => {
    try {
      setLoading(true);
      const results = await search_employees(searchParams);
      setEmployees(results);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Search Employees</h1>
        <p className="page-description">Find employees by name, email, or department</p>
      </div>

      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Search Query</label>
            <input 
              type="text"
              className="input"
              value={searchParams.q || ''}
              onChange={(e) => setSearchParams(prev => ({ 
                ...prev, 
                q: e.target.value 
              }))}
              placeholder="Search by name or email..."
            />
          </div>

          <div className="filter-group">
            <label className="filter-label">Department</label>
            <input 
              type="text"
              className="input"
              value={searchParams.department || ''}
              onChange={(e) => setSearchParams(prev => ({ 
                ...prev, 
                department: e.target.value 
              }))}
              placeholder="Filter by department..."
            />
          </div>

          <div className="filter-group">
            <label className="filter-label">Limit</label>
            <select 
              className="select"
              value={searchParams.limit}
              onChange={(e) => setSearchParams(prev => ({ 
                ...prev, 
                limit: Number(e.target.value) 
              }))}
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>

        {loading && <div className="loading">Searching employees...</div>}
        {error && <div className="error">Error: {error}</div>}

        {employees.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Department</th>
                <th>Manager ID</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((employee) => (
                <tr key={employee.id}>
                  <td>{employee.name}</td>
                  <td>{employee.email}</td>
                  <td>{employee.department}</td>
                  <td>{employee.manager_id || 'N/A'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {!loading && searchParams.q && searchParams.q.length >= 2 && employees.length === 0 && (
          <div className="empty-state">
            <div className="empty-state-title">No employees found</div>
            <p>No employees match your search criteria.</p>
          </div>
        )}

        {(!searchParams.q || searchParams.q.length < 2) && !loading && (
          <div className="empty-state">
            <div className="empty-state-title">Start searching</div>
            <p>Enter at least 2 characters to search for employees.</p>
          </div>
        )}
      </div>
    </div>
  );
}