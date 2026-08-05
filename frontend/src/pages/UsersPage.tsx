import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { UserResponse, UserListParams, USER_ROLE_OPTIONS } from '../types';
import { get_users } from '../api-client';

function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<UserListParams>({});
  const [pagination, setPagination] = useState({
    page: 1,
    page_size: 20,
    total: 0,
    total_pages: 0
  });

  const loadUsers = async (params: UserListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_users(params);
      setUsers(response.users);
      setPagination({
        page: response.page,
        page_size: response.page_size,
        total: response.total,
        total_pages: response.total_pages
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers(filters);
  }, [filters]);

  const handleFilterChange = (key: keyof UserListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value,
      page: 1
    }));
  };

  const handlePageChange = (newPage: number) => {
    setFilters(prev => ({
      ...prev,
      page: newPage
    }));
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getRoleBadge = (role: string) => {
    const roleColors: Record<string, string> = {
      employee: 'var(--gray-100)',
      manager: 'var(--primary-light)',
      finance_admin: 'var(--warning)',
      system_admin: 'var(--danger)'
    };
    
    return (
      <span 
        className="category-badge"
        style={{ 
          backgroundColor: roleColors[role] || 'var(--gray-100)',
          color: role === 'system_admin' || role === 'finance_admin' ? 'white' : 'inherit'
        }}
      >
        {role.replace('_', ' ')}
      </span>
    );
  };

  const columns: Column<UserResponse>[] = [
    {
      key: 'full_name',
      header: 'Full Name',
      render: (value, row) => <span>{value || `${row.first_name} ${row.last_name}`}</span>
    },
    {
      key: 'email',
      header: 'Email'
    },
    {
      key: 'role',
      header: 'Role',
      render: (value) => getRoleBadge(value as string)
    },
    {
      key: 'manager_name',
      header: 'Manager',
      render: (value) => <span>{value || 'N/A'}</span>
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => <span>{formatDate(value as string)}</span>
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <p className="page-subtitle">View all system users and their roles</p>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Role</label>
          <select
            className="form-control form-select"
            value={filters.role || ''}
            onChange={(e) => handleFilterChange('role', e.target.value)}
          >
            <option value="">All Roles</option>
            {USER_ROLE_OPTIONS.map(role => (
              <option key={role} value={role}>
                {role.replace('_', ' ')}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-control"
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
            placeholder="Search by name or email..."
            maxLength={100}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Page Size</label>
          <select
            className="form-control form-select"
            value={filters.page_size || 20}
            onChange={(e) => handleFilterChange('page_size', e.target.value)}
          >
            <option value={10}>10 per page</option>
            <option value={20}>20 per page</option>
            <option value={50}>50 per page</option>
            <option value={100}>100 per page</option>
          </select>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 className="card-title">
              Users ({pagination.total} total)
            </h2>
            <div style={{ fontSize: '0.875rem', color: 'var(--gray-500)' }}>
              Page {pagination.page} of {pagination.total_pages}
            </div>
          </div>
        </div>
        <div className="card-body">
          <DataTable
            data={users}
            columns={columns}
            loading={loading}
            error={error}
          />
          
          {pagination.total_pages > 1 && (
            <div style={{ 
              display: 'flex', 
              justifyContent: 'center', 
              alignItems: 'center', 
              gap: '0.5rem',
              marginTop: '1.5rem',
              paddingTop: '1.5rem',
              borderTop: '1px solid var(--gray-200)'
            }}>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={pagination.page === 1}
              >
                Previous
              </button>
              
              <span style={{ margin: '0 1rem', fontSize: '0.875rem' }}>
                Page {pagination.page} of {pagination.total_pages}
              </span>
              
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={pagination.page === pagination.total_pages}
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default UsersPage;