import { useState, useEffect, useCallback } from 'react';
import { get_permissions } from '../api-client';
import { PermissionResponse, PermissionListParams } from '../types';
export default function PermissionsPage() {
  const [permissions, setPermissions] = useState<PermissionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PermissionListParams>({});
  const [resources, setResources] = useState<string[]>([]);
  const loadPermissions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await get_permissions(filters);
      setPermissions(res.items || []);
      const uniqueResources = [...new Set((res.items || []).map((p) => p.resource).filter(Boolean) as string[])];
      setResources(uniqueResources);
    } catch {
    } finally {
      setLoading(false);
    }
  }, [filters]);
  useEffect(() => {
    loadPermissions();
  }, [loadPermissions]);
  const groupedPermissions = permissions.reduce((acc, perm) => {
    const resource = perm.resource || 'other';
    if (!acc[resource]) acc[resource] = [];
    acc[resource].push(perm);
    return acc;
  }, {} as Record<string, PermissionResponse[]>);
  if (loading) {
    return (
      <div className="loading-spinner">
        <div className="spinner" />
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Permissions</h1>
          <p className="page-subtitle">Available system permissions</p>
        </div>
      </div>
      <div className="filters-bar">
        <select
          className="form-select filter-select"
          value={filters.resource || ''}
          onChange={(e) => setFilters({ ...filters, resource: e.target.value || undefined })}
        >
          <option value="">All Resources</option>
          {resources.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>
      {permissions.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">🔑</div>
            <div className="empty-state-title">No permissions found</div>
            <div className="empty-state-text">Try adjusting your filters</div>
          </div>
        </div>
      ) : (
        Object.entries(groupedPermissions).map(([resource, perms]) => (
          <div key={resource} className="card" style={{ marginBottom: 20 }}>
            <div className="card-header">
              <h3 className="card-title" style={{ textTransform: 'capitalize' }}>
                {resource} <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>({perms.length})</span>
              </h3>
            </div>
            <div className="permission-grid">
              {perms.map((perm) => (
                <div key={perm.id} className="permission-card">
                  <div className="permission-code">{perm.code}</div>
                  <div className="permission-name">{perm.name}</div>
                  {perm.description && <div className="permission-desc">{perm.description}</div>}
                  <div style={{ marginTop: 8 }}>
                    <span className="pill pill-default" style={{ fontSize: 11 }}>{perm.action}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}