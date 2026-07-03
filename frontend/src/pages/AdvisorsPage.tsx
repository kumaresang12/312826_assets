import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
import { get_advisors } from '../api-client'
import type { Advisor, AdvisorsListParams } from '../types'

export default function AdvisorsPage() {
  const [advisors, setAdvisors] = useState<Advisor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<AdvisorsListParams>({});
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const navigate = useNavigate();

  const loadData = async (params: AdvisorsListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const data = await get_advisors(params);
      setAdvisors(data.items);
      setPagination({ page: data.page, pages: data.pages, total: data.total });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const updateFilters = (newFilters: Partial<AdvisorsListParams>) => {
    setFilters({ ...filters, ...newFilters, page: 1 });
  };

  const uniqueDepartments = [...new Set(advisors.map(a => a.department))].sort();

  const columns: Column<Advisor>[] = [
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'department', header: 'Department' },
    { 
      key: 'current_advisees', 
      header: 'Current Advisees',
      render: (value: Advisor[keyof Advisor], row: Advisor) => `${value}/${row.max_advisees}`
    },
    {
      key: 'is_available',
      header: 'Available',
      render: (value: Advisor[keyof Advisor]) => (
        <span className={`status-pill ${value ? 'status-approved' : 'status-rejected'}`}>
          {value ? 'Available' : 'Unavailable'}
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value: Advisor[keyof Advisor], row: Advisor) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn btn-outline"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/advisors/${row.id}/advisees`);
            }}
          >
            View Advisees
          </button>
        </div>
      )
    }
  ];

  if (loading && advisors.length === 0) {
    return <div className="loading">Loading advisors...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Advisors</h1>
        <p className="page-subtitle">Manage academic advisors and their assignments</p>
      </div>

      <div className="card">
        <div className="filters">
          <input
            type="text"
            placeholder="Search advisors..."
            className="input"
            value={filters.search || ''}
            onChange={(e) => updateFilters({ search: e.target.value || undefined })}
          />
          <select
            className="select"
            value={filters.department || ''}
            onChange={(e) => updateFilters({ department: e.target.value || undefined })}
          >
            <option value="">All Departments</option>
            {uniqueDepartments.map(dept => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </select>
          <label className="checkbox-item">
            <input
              type="checkbox"
              checked={filters.available_only || false}
              onChange={(e) => updateFilters({ available_only: e.target.checked || undefined })}
            />
            Available Only
          </label>
        </div>

        {error && <div className="toast error">{error}</div>}

        <DataTable data={advisors} columns={columns} />

        {pagination.pages > 1 && (
          <div className="pagination">
            <button
              className="btn btn-outline"
              disabled={pagination.page === 1}
              onClick={() => updateFilters({ page: pagination.page - 1 })}
            >
              Previous
            </button>
            <span>Page {pagination.page} of {pagination.pages}</span>
            <button
              className="btn btn-outline"
              disabled={pagination.page === pagination.pages}
              onClick={() => updateFilters({ page: pagination.page + 1 })}
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}