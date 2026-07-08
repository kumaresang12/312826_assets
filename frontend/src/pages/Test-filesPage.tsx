import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { type Column } from '../components/DataTable';
import { get_test_files, get_packages, update_test_file } from '../api-client';
import { TEST_FILE_STATUS_OPTIONS, FRAMEWORK_OPTIONS } from '../types';
import type { TestFileResponse, TestFileRequest, TestFileListParams, PackageResponse } from '../types';

export default function TestFilesPage() {
  const [testFiles, setTestFiles] = useState<TestFileResponse[]>([]);
  const [packages, setPackages] = useState<PackageResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingFile, setEditingFile] = useState<TestFileResponse | null>(null);
  const [form, setForm] = useState<TestFileRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [filters, setFilters] = useState<TestFileListParams>({
    package_id: searchParams.get('package_id') || undefined,
    status: (searchParams.get('status') as any) || undefined,
    framework: (searchParams.get('framework') as any) || undefined,
    search: searchParams.get('search') || '',
    page: 1,
    page_size: 20
  });

  useEffect(() => {
    loadData();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [testFilesResponse, packagesResponse] = await Promise.all([
        get_test_files(filters),
        get_packages()
      ]);
      setTestFiles(testFilesResponse.items);
      setPackages(packagesResponse.items);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key: keyof TestFileListParams, value: string) => {
    const newFilters = { ...filters, [key]: value || undefined, page: 1 };
    setFilters(newFilters);
    
    const params = new URLSearchParams();
    Object.entries(newFilters).forEach(([k, v]) => {
      if (v) params.set(k, String(v));
    });
    setSearchParams(params);
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFile) return;
    
    try {
      setSubmitting(true);
      const updated = await update_test_file(editingFile.id, form);
      setTestFiles(prev => prev.map(f => f.id === updated.id ? updated : f));
      setShowEditModal(false);
      setEditingFile(null);
      setToast('Test file updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (file: TestFileResponse) => {
    setEditingFile(file);
    setForm({
      status: file.status,
      migration_errors: file.migration_errors || ''
    });
    setShowEditModal(true);
  };

  const getStatusBadge = (status: string) => (
    <span className={`badge badge-${status}`}>{status}</span>
  );

  const getFrameworkBadge = (framework: string) => (
    <span className={`badge badge-${framework}`}>{framework}</span>
  );

  const columns: Column<TestFileResponse>[] = [
    { key: 'filename', header: 'Filename' },
    { key: 'package_name', header: 'Package', render: (value) => value || '-' },
    { key: 'framework', header: 'Framework', render: (value) => getFrameworkBadge(value as string) },
    { key: 'status', header: 'Status', render: (value) => getStatusBadge(value as string) },
    { key: 'line_count', header: 'Lines', render: (value) => value || '-' },
    { key: 'migrated_at', header: 'Migrated At', render: (value) => value ? new Date(value as string).toLocaleDateString() : '-' }
  ];

  if (loading) return <div className="loading">Loading test files...</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Files</h1>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Package</label>
          <select 
            className="form-input" 
            value={filters.package_id || ''} 
            onChange={(e) => handleFilterChange('package_id', e.target.value)}
          >
            <option value="">All Packages</option>
            {packages.map(pkg => (
              <option key={pkg.id} value={pkg.id}>{pkg.name}</option>
            ))}
          </select>
        </div>
        
        <div className="form-group">
          <label className="form-label">Status</label>
          <select 
            className="form-input" 
            value={filters.status || ''} 
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {TEST_FILE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        
        <div className="form-group">
          <label className="form-label">Framework</label>
          <select 
            className="form-input" 
            value={filters.framework || ''} 
            onChange={(e) => handleFilterChange('framework', e.target.value)}
          >
            <option value="">All Frameworks</option>
            {FRAMEWORK_OPTIONS.map(fw => (
              <option key={fw} value={fw}>{fw}</option>
            ))}
          </select>
        </div>
        
        <div className="form-group">
          <label className="form-label">Search</label>
          <input 
            className="form-input" 
            type="text" 
            placeholder="Search files..." 
            value={filters.search || ''} 
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
      </div>

      <DataTable 
        data={testFiles} 
        columns={columns}
        actions={(file) => (
          <div className="actions">
            <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/test-files/${file.id}`)}>
              View Details
            </button>
            <button className="btn btn-secondary btn-sm" onClick={() => openEditModal(file)}>
              Edit
            </button>
          </div>
        )}
      />

      {showEditModal && editingFile && (
        <div className="modal" onClick={() => setShowEditModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Test File</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select 
                  className="form-input" 
                  value={form.status || ''} 
                  onChange={(e) => setForm({...form, status: e.target.value as any})}
                >
                  {TEST_FILE_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Migration Errors</label>
                <textarea 
                  className="form-input" 
                  rows={4}
                  value={form.migration_errors || ''} 
                  onChange={(e) => setForm({...form, migration_errors: e.target.value})} 
                  placeholder="Any migration errors..."
                />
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