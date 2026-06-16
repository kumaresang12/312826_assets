import React, { useState, useEffect } from 'react';
import { get_permissions } from '../api-client';
import type { PermissionResponse } from '../types';
export default function PermissionsPage() {
  const [permissions, setPermissions] = useState<PermissionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resourceFilter, setResourceFilter] = useState('');
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_permissions({ resource: resourceFilter || undefined });
        setPermissions(data.items);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [resourceFilter]);
  const groupPermissionsByResource = (perms: PermissionResponse[]) => {
    const groups: Record<string, PermissionResponse[]> = {};
    perms.forEach((p) => {
      if (!groups[p.resource]) groups[p.resource] = [];
      groups[p.resource].push(p);
    });
    return groups;
  };
  const resources = [...new Set(permissions.map((p) => p.resource))];
  const permissionGroups = groupPermissionsByResource(permissions);
  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Permissions</h1>
        </div>
        <div className="card">
          <div className="card-body">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="loading-skeleton skeleton-row" />
            ))}
          </div>
        </div>
      </div>
    );
  }
  if (error) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Permissions</h1>
        </div>
        <div className="toast error" style={{ position: 'relative' }}>{error}</div>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Permissions</h1>
          <p className="page-subtitle">{permissions.length} permissions available</p>
        </div>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={resourceFilter} onChange={(e) => setResourceFilter(e.target.value)}>
          <option value="">All Resources</option>
          {resources.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
      </div>
      <div style={{ display: 'grid', gap: 20 }}>
        {Object.entries(permissionGroups).map(([resource, perms]) => (
          <div key={resource} className="card">
            <div className="card-header">
              <h3 className="card-title" style={{ textTransform: 'capitalize' }}>{resource}</h3>
              <span className="status-badge system">{perms.length} permissions</span>
            </div>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Name</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                {perms.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <span className={`status-badge ${p.action === 'manage' ? 'active' : p.action === 'delete' ? 'locked' : 'pending'}`}>
                        {p.action}
                      </span>
                    </td>
                    <td style={{ fontWeight: 500 }}>{p.name}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{p.description || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </div>
  );
}