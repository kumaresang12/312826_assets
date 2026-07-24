import { useState, useEffect } from 'react';
import { get_users } from '../api-client';
import { STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { UserResponse, UsersListParams } from '../types';

export default function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState<UsersListParams>({
    status: undefined,
    search: '',
    page: 1,
    page_size: 20
  });
  const [totalUsers, setTotalUsers] = useState(0);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadUsers();
  }, [filters.status, filters.page, filters.page_size]);

  useEffect(() => {
    if (debounce) {
      clearTimeout(debounce);
    }
    
    const timeoutId = setTimeout(() => {
      loadUsers();
    }, 500);
    
    setDebounce(timeoutId);
    
    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [filters.search]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const params = { ...filters };
      if (!params.search) delete params.search;
      if (!params.status) delete params.status;
      
      const response = await get_users(params);
      setUsers(response.users);
      setTotalUsers(response.total);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = (status: string) => {
    setFilters({
      ...filters,
      status: status === 'all' ? undefined : status as typeof filters.status,
      page: 1
    });
  };

  const handleSearchChange = (search: string) => {
    setFilters({
      ...filters,
      search,
      page: 1
    });
  };

  const userColumns = [
    { key: 'first_name' as keyof UserResponse, header: 'First Name' },
    { key: 'last_name' as keyof UserResponse, header: 'Last Name' },
    { key: 'email' as keyof UserResponse, header: 'Email' },
    {
      key: 'date_of_birth' as keyof UserResponse,
      header: 'Date of Birth',
      render: (value: UserResponse[keyof UserResponse]) => 
        new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'status' as keyof UserResponse,
      header: 'Status',
      render: (value: UserResponse[keyof UserResponse]) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'created_at' as keyof UserResponse,
      header: 'Created',
      render: (value: UserResponse[keyof UserResponse]) => 
        new Date(String(value)).toLocaleDateString()
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1>Users Management</h1>
        <p>Manage and view all registered users</p>
      </div>

      <div className="card">
        <div className="filters">
          <div className="form-group">
            <label>Status Filter</label>
            <select
              value={filters.status || 'all'}
              onChange={(e) => handleStatusChange(e.target.value)}
            >
              <option value="all">All Statuses</option>
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Search Users</label>
            <input
              type="text"
              value={filters.search || ''}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search by name or email..."
            />
          </div>
        </div>

        {loading ? (
          <div className="loading">
            <div className="spinner"></div>
            <p>Loading users...</p>
          </div>
        ) : error ? (
          <div className="form-error">{error}</div>
        ) : (
          <>
            <div style={{ marginBottom: '1rem', color: 'var(--text-secondary)' }}>
              Showing {users.length} of {totalUsers} users
            </div>
            <DataTable data={users} columns={userColumns} />
          </>
        )}
      </div>
    </div>
  );
}