import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_users } from '../api-client';
import type { UserResponse } from '../types';
export default function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  useEffect(() => {
    const loadUsers = async () => {
      setLoading(true);
      try {
        const result = await list_users({ search: search || undefined, limit: 100 });
        setUsers(result.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    loadUsers();
  }, [search]);
  const columns: Column<UserResponse>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (value, row) => (
        <div className="flex items-center gap-3">
          <div className="avatar avatar-sm">
            {row.avatar_url ? (
              <img src={row.avatar_url} alt={String(value)} />
            ) : (
              String(value).charAt(0)
            )}
          </div>
          {String(value)}
        </div>
      )
    },
    { key: 'email', header: 'Email' },
    {
      key: 'role',
      header: 'Role',
      render: (value) => <span className="pill pill-medium">{String(value)}</span>
    },
    {
      key: 'is_active',
      header: 'Status',
      render: (value) => (
        <span className={`pill ${value ? 'pill-active' : 'pill-archived'}`}>
          {value ? 'Active' : 'Inactive'}
        </span>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Users</h1>
          <p className="page-subtitle">{users.length} users</p>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label>Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search users..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>
      <div className="card">
        <DataTable<UserResponse>
          data={users}
          columns={columns}
          keyField="id"
          loading={loading}
          emptyMessage="No users found"
        />
      </div>
    </div>
  );
}