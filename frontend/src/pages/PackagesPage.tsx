import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { type Column } from '../components/DataTable';
import { get_packages, create_package, update_package, delete_package, start_migration } from '../api-client';
import { PACKAGE_STATUS_OPTIONS, PRIORITY_OPTIONS, FRAMEWORK_OPTIONS } from '../types';
import type { PackageResponse, PackageRequest, PackageListParams } from '../types';

export default function PackagesPage() {
  const [packages, setPackages] = useState<PackageResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingPackage, setEditingPackage] = useState<PackageResponse | null>(null);
  const [form, setForm] = useState<PackageRequest>({ name: '', path: '', priority: 'medium' });
  const [submitting, setSubmitting] = useState(false);
  const [migrating, setMigrating] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [filters, setFilters] = useState<PackageListParams>({
    status: (searchParams.get('status') as any) || undefined,
    search: searchParams.get('search') || '',
    page: 1,
    page_size: 20
  });

  useEffect(() => {
    loadPackages();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadPackages = async () => {
    try {
      setLoading(true);
      const response = await get_packages(filters);
      setPackages(response.items);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key: keyof PackageListParams, value: string) => {
    const newFilters = { ...filters, [key]: value || undefined, page: 1 };
    setFilters(newFilters);
    
    const params = new URLSearchParams();
    Object.entries(newFilters).forEach(([k, v]) => {
      if (v) params.set(k, String(v));
    });
    setSearchParams(params);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const newPackage = await create_package(form);
      setPackages(prev => [...prev, newPackage]);
      setShowCreateModal(false);
      setForm({ name: '', path: '', priority: 'medium' });
      setToast('Package created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPackage) return;
    
    try {
      setSubmitting(true);
      const updated = await update_package(editingPackage.id, form);
      setPackages(prev => prev.map(p => p.id === updated.id ? updated : p));
      setShowEditModal(false);
      setEditingPackage(null);
      setToast('Package updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (pkg: PackageResponse) => {
    if (!window.confirm(`Delete package "${pkg.name}"?`)) return;
    
    try {
      await delete_package(pkg.id);
      setPackages(prev => prev.filter(p => p.id !== pkg.id));
      setToast('Package deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStartMigration = async (pkg: PackageResponse) => {
    try {
      setMigrating(pkg.id);
      await start_migration(pkg.id);
      setPackages(prev => prev.map(p => p.id === pkg.id ? { ...p, status: 'in_progress' } : p));
      setToast('Migration started');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setMigrating(null);
    }
  };

  const openEditModal = (pkg: PackageResponse) => {
    setEditingPackage(pkg);
    setForm({
      name: pkg.name,
      path: pkg.path,
      description: pkg.description || '',
      framework: pkg.framework || undefined,
      priority: pkg.priority
    });
    setShowEditModal(true);
  };

  const getStatusBadge = (status: string) => (
    <span className={`badge badge-${status.replace('_', '-')}`}>{status.replace('_', ' ')}</span>
  );

  const getPriorityBadge = (priority: string) => (
    <span className={`badge badge-${priority}`}>{priority}</span>
  );

  const getFrameworkBadge = (framework: string | null) => 
    framework ? <span className={`badge badge-${framework}`}>{framework}</span> : '-';

  const columns: Column<PackageResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (value) => getStatusBadge(value as string) },
    { key: 'framework', header: 'Framework', render: (value) => getFrameworkBadge(value as string) },
    { key: 'priority', header: 'Priority', render: (value) => getPriorityBadge(value as string) },
    { key: 'test_file_count', header: 'Test Files' },
    { key: 'migrated_count', header: 'Migrated' },
    { key: 'success_rate', header: 'Success Rate', render: (value) => value ? `${Math.round(value as number)}%` : '-' },
    { key: 'last_migration', header: 'Last Migration', render: (value) => value ? new Date(value as string).toLocaleDateString() : '-' }
  ];

  if (loading) return <div className="loading">Loading packages...</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Packages</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Package
        </button>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select 
            className="form-input" 
            value={filters.status || ''} 
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {PACKAGE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        
        <div className="form-group">
          <label className="form-label">Search</label>
          <input 
            className="form-input" 
            type="text" 
            placeholder="Search packages..." 
            value={filters.search || ''} 
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
      </div>

      <DataTable 
        data={packages} 
        columns={columns}
        actions={(pkg) => (
          <div className="actions">
            {pkg.status === 'pending' && (
              <button 
                className="btn btn-primary btn-sm" 
                onClick={() => handleStartMigration(pkg)}
                disabled={migrating === pkg.id}
              >
                {migrating === pkg.id ? 'Starting...' : 'Start Migration'}
              </button>
            )}
            <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/packages/${pkg.id}`)}>
              View Details
            </button>
            <button className="btn btn-secondary btn-sm" onClick={() => openEditModal(pkg)}>
              Edit
            </button>
            <button className="btn btn-secondary btn-sm" onClick={() => handleDelete(pkg)}>
              Delete
            </button>
          </div>
        )}
      />

      {showCreateModal && (
        <div className="modal" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Package</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input 
                  className="form-input" 
                  type="text" 
                  required 
                  value={form.name} 
                  onChange={(e) => setForm({...form, name: e.target.value})} 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Path *</label>
                <input 
                  className="form-input" 
                  type="text" 
                  required 
                  value={form.path} 
                  onChange={(e) => setForm({...form, path: e.target.value})} 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <input 
                  className="form-input" 
                  type="text" 
                  value={form.description || ''} 
                  onChange={(e) => setForm({...form, description: e.target.value})} 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Framework</label>
                <select 
                  className="form-input" 
                  value={form.framework || ''} 
                  onChange={(e) => setForm({...form, framework: (e.target.value as any) || undefined})}
                >
                  <option value="">Select framework</option>
                  {FRAMEWORK_OPTIONS.map(fw => (
                    <option key={fw} value={fw}>{fw}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select 
                  className="form-input" 
                  value={form.priority || 'medium'} 
                  onChange={(e) => setForm({...form, priority: e.target.value as any})}
                >
                  {PRIORITY_OPTIONS.map(priority => (
                    <option key={priority} value={priority}>{priority}</option>
                  ))}
                </select>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingPackage && (
        <div className="modal" onClick={() => setShowEditModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Package</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input 
                  className="form-input" 
                  type="text" 
                  required 
                  value={form.name} 
                  onChange={(e) => setForm({...form, name: e.target.value})} 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Path *</label>
                <input 
                  className="form-input" 
                  type="text" 
                  required 
                  value={form.path} 
                  onChange={(e) => setForm({...form, path: e.target.value})} 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <input 
                  className="form-input" 
                  type="text" 
                  value={form.description || ''} 
                  onChange={(e) => setForm({...form, description: e.target.value})} 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Framework</label>
                <select 
                  className="form-input" 
                  value={form.framework || ''} 
                  onChange={(e) => setForm({...form, framework: (e.target.value as any) || undefined})}
                >
                  <option value="">Select framework</option>
                  {FRAMEWORK_OPTIONS.map(fw => (
                    <option key={fw} value={fw}>{fw}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select 
                  className="form-input" 
                  value={form.priority || 'medium'} 
                  onChange={(e) => setForm({...form, priority: e.target.value as any})}
                >
                  {PRIORITY_OPTIONS.map(priority => (
                    <option key={priority} value={priority}>{priority}</option>
                  ))}
                </select>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Updating...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}