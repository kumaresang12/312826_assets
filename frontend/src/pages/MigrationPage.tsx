import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_package, get_test_files, get_migration, update_package, get_test_file } from '../api-client';
import { FRAMEWORK_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { type Column } from '../components/DataTable';
import type { PackageResponse, TestFileResponse, MigrationResponse, PackageRequest } from '../types';

export default function MigrationPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<PackageResponse | TestFileResponse | MigrationResponse | null>(null);
  const [testFiles, setTestFiles] = useState<TestFileResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [form, setForm] = useState<PackageRequest>({ name: '', path: '', priority: 'medium' });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const currentPath = window.location.pathname;
  const isPackageDetail = currentPath.includes('/packages/');
  const isTestFileDetail = currentPath.includes('/test-files/');
  const isMigrationDetail = currentPath.includes('/migrations/');

  useEffect(() => {
    if (id) {
      loadItemData();
    }
  }, [id, currentPath]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadItemData = async () => {
    if (!id) return;

    try {
      setLoading(true);
      
      if (isPackageDetail) {
        const [packageData, testFilesData] = await Promise.all([
          get_package(id),
          get_test_files({ package_id: id })
        ]);
        setItem(packageData);
        setTestFiles(testFilesData.items);
      } else if (isTestFileDetail) {
        const testFileData = await get_test_file(id);
        setItem(testFileData);
      } else if (isMigrationDetail) {
        const migrationData = await get_migration(id);
        setItem(migrationData);
      }
      
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!item || !isPackageDetail) return;

    try {
      setSubmitting(true);
      const updated = await update_package(item.id, form);
      setItem(updated);
      setShowEditModal(false);
      setToast('Package updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = () => {
    if (item && isPackageDetail) {
      const pkg = item as PackageResponse;
      setForm({
        name: pkg.name,
        path: pkg.path,
        description: pkg.description || '',
        framework: pkg.framework || undefined,
        priority: pkg.priority
      });
      setShowEditModal(true);
    }
  };

  const getBackPath = () => {
    if (isPackageDetail) return '/packages';
    if (isTestFileDetail) return '/test-files';
    if (isMigrationDetail) return '/migrations';
    return '/';
  };

  const getBackLabel = () => {
    if (isPackageDetail) return 'Back to Packages';
    if (isTestFileDetail) return 'Back to Files';
    if (isMigrationDetail) return 'Back to Migrations';
    return 'Back';
  };

  const getStatusBadge = (status: string) => (
    <span className={`badge badge-${status.replace('_', '-')}`}>{status.replace('_', ' ')}</span>
  );

  const getPriorityBadge = (priority: string) => (
    <span className={`badge badge-${priority}`}>{priority}</span>
  );

  const getFrameworkBadge = (framework: string | null) => 
    framework ? <span className={`badge badge-${framework}`}>{framework}</span> : '-';

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">Error: {error}</div>;
  if (!item) return <div className="error">Item not found</div>;

  const testFileColumns: Column<TestFileResponse>[] = [
    { key: 'filename', header: 'Filename' },
    { key: 'status', header: 'Status', render: (value) => getStatusBadge(value as string) },
    { key: 'framework', header: 'Framework', render: (value) => getFrameworkBadge(value as string) },
    { key: 'line_count', header: 'Lines', render: (value) => value || '-' },
    { key: 'migrated_at', header: 'Migrated At', render: (value) => value ? new Date(value as string).toLocaleDateString() : '-' }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          {isPackageDetail && 'Package Details'}
          {isTestFileDetail && 'Test File Details'}
          {isMigrationDetail && 'Migration Details'}
        </h1>
        <div className="actions">
          {isPackageDetail && (
            <button className="btn btn-primary" onClick={openEditModal}>
              Edit Package
            </button>
          )}
          <button className="btn btn-secondary" onClick={() => navigate(getBackPath())}>
            {getBackLabel()}
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            {isPackageDetail && (item as PackageResponse).name}
            {isTestFileDetail && (item as TestFileResponse).filename}
            {isMigrationDetail && `Migration for ${(item as MigrationResponse).package_name || 'Package'}`}
          </h2>
        </div>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
          {isPackageDetail && (
            <>
              <div>
                <strong>Status:</strong> {getStatusBadge((item as PackageResponse).status)}
              </div>
              <div>
                <strong>Path:</strong> {(item as PackageResponse).path}
              </div>
              <div>
                <strong>Framework:</strong> {getFrameworkBadge((item as PackageResponse).framework)}
              </div>
              <div>
                <strong>Priority:</strong> {getPriorityBadge((item as PackageResponse).priority)}
              </div>
              <div>
                <strong>Test Files:</strong> {(item as PackageResponse).test_file_count}
              </div>
              <div>
                <strong>Migrated:</strong> {(item as PackageResponse).migrated_count}
              </div>
              <div>
                <strong>Success Rate:</strong> {(item as PackageResponse).success_rate ? `${Math.round((item as PackageResponse).success_rate!)}%` : '-'}
              </div>
              <div>
                <strong>Created:</strong> {new Date((item as PackageResponse).created_at).toLocaleDateString()}
              </div>
              {(item as PackageResponse).description && (
                <div style={{ gridColumn: '1 / -1' }}>
                  <strong>Description:</strong> {(item as PackageResponse).description}
                </div>
              )}
            </>
          )}

          {isTestFileDetail && (
            <>
              <div>
                <strong>Status:</strong> {getStatusBadge((item as TestFileResponse).status)}
              </div>
              <div>
                <strong>Path:</strong> {(item as TestFileResponse).filepath}
              </div>
              <div>
                <strong>Framework:</strong> {getFrameworkBadge((item as TestFileResponse).framework)}
              </div>
              <div>
                <strong>Package:</strong> {(item as TestFileResponse).package_name || '-'}
              </div>
              <div>
                <strong>Lines:</strong> {(item as TestFileResponse).line_count || '-'}
              </div>
              <div>
                <strong>Created:</strong> {new Date((item as TestFileResponse).created_at).toLocaleDateString()}
              </div>
              {(item as TestFileResponse).migrated_at && (
                <div>
                  <strong>Migrated:</strong> {new Date((item as TestFileResponse).migrated_at).toLocaleDateString()}
                </div>
              )}
              {(item as TestFileResponse).migration_errors && (
                <div style={{ gridColumn: '1 / -1' }}>
                  <strong>Migration Errors:</strong>
                  <pre style={{ background: '#f8f9fa', padding: '0.5rem', borderRadius: '4px', marginTop: '0.5rem', fontSize: '0.8rem' }}>
                    {(item as TestFileResponse).migration_errors}
                  </pre>
                </div>
              )}
            </>
          )}

          {isMigrationDetail && (
            <>
              <div>
                <strong>Status:</strong> {getStatusBadge((item as MigrationResponse).status)}
              </div>
              <div>
                <strong>Files Total:</strong> {(item as MigrationResponse).files_total}
              </div>
              <div>
                <strong>Files Completed:</strong> {(item as MigrationResponse).files_completed}
              </div>
              <div>
                <strong>Files Failed:</strong> {(item as MigrationResponse).files_failed || 0}
              </div>
              <div>
                <strong>Progress:</strong> {(item as MigrationResponse).progress_percent ? `${Math.round((item as MigrationResponse).progress_percent!)}%` : '-'}
              </div>
              <div>
                <strong>Started:</strong> {(item as MigrationResponse).started_at ? new Date((item as MigrationResponse).started_at).toLocaleString() : '-'}
              </div>
              {(item as MigrationResponse).completed_at && (
                <div>
                  <strong>Completed:</strong> {new Date((item as MigrationResponse).completed_at).toLocaleString()}
                </div>
              )}
              {(item as MigrationResponse).error_message && (
                <div style={{ gridColumn: '1 / -1' }}>
                  <strong>Error:</strong>
                  <pre style={{ background: '#fee2e2', padding: '0.5rem', borderRadius: '4px', marginTop: '0.5rem', fontSize: '0.8rem' }}>
                    {(item as MigrationResponse).error_message}
                  </pre>
                </div>
              )}
            </>
          )}
        </div>

        {isMigrationDetail && (item as MigrationResponse).progress_percent !== undefined && (
          <div style={{ marginTop: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span>Progress</span>
              <span>{Math.round((item as MigrationResponse).progress_percent!)}%</span>
            </div>
            <div className="progress-bar">
              <div 
                className="progress-fill" 
                style={{ width: `${(item as MigrationResponse).progress_percent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {isPackageDetail && testFiles.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Test Files</h2>
          </div>
          <DataTable 
            data={testFiles} 
            columns={testFileColumns}
            onRowClick={(file) => navigate(`/test-files/${file.id}`)}
          />
        </div>
      )}

      {showEditModal && isPackageDetail && (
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