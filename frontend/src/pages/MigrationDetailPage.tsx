import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_migration, update_migration, list_test_executions, list_validations } from '../api-client';
import type { MigrationResponse, MigrationUpdate, TestExecutionResponse, ValidationResponse, MigrationStatus } from '../types';
import { MIGRATION_STATUS_OPTIONS } from '../types';
function getMigrationStatusPill(status: MigrationStatus) {
  const colors: Record<MigrationStatus, string> = {
    planning: 'pill-gray',
    in_progress: 'pill-blue',
    testing: 'pill-yellow',
    completed: 'pill-green',
    failed: 'pill-red',
  };
  return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
}
export default function MigrationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [migration, setMigration] = useState<MigrationResponse | null>(null);
  const [tests, setTests] = useState<TestExecutionResponse[]>([]);
  const [validations, setValidations] = useState<ValidationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<MigrationUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [migrationData, testsData, validationsData] = await Promise.all([
        get_migration(id),
        list_test_executions({ migration_id: id, page_size: 10 }),
        list_validations({ migration_id: id, page_size: 10 }),
      ]);
      setMigration(migrationData);
      setTests(testsData.items);
      setValidations(validationsData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openEditModal = () => {
    if (!migration) return;
    setEditForm({
      name: migration.name,
      description: migration.description || '',
      status: migration.status,
      target_go_live: migration.target_go_live || '',
      owner: migration.owner || '',
    });
    setShowEditModal(true);
  };
  const handleEdit = async () => {
    if (!migration) return;
    setSubmitting(true);
    try {
      const updated = await update_migration(migration.id, editForm);
      setMigration(updated);
      setShowEditModal(false);
      setToast('Migration updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        Loading migration details...
      </div>
    );
  }
  if (error) {
    return (
      <div className="card">
        <div className="card-body">
          <p style={{ color: 'var(--danger)' }}>Error: {error}</p>
          <button className="btn btn-primary" onClick={loadData}>Retry</button>
        </div>
      </div>
    );
  }
  if (!migration) return null;
  return (
    <div>
      <button className="back-btn" onClick={() => navigate(-1)}>← Back to Migrations</button>
      <div className="page-header">
        <h1 className="page-title">{migration.name}</h1>
        <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">{getMigrationStatusPill(migration.status)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Owner</div>
              <div className="detail-value">{migration.owner || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Source Database</div>
              <div className="detail-value">{migration.source_database}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Target Database</div>
              <div className="detail-value">{migration.target_database}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Target Go Live</div>
              <div className="detail-value">{migration.target_go_live ? new Date(migration.target_go_live).toLocaleDateString() : '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(migration.created_at).toLocaleString()}</div>
            </div>
          </div>
          {migration.description && (
            <div style={{ marginTop: '1rem' }}>
              <div className="detail-label">Description</div>
              <div className="detail-value">{migration.description}</div>
            </div>
          )}
        </div>
      </div>
      <h2 className="section-title">Related Tests ({tests.length})</h2>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        {tests.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-text">No tests found</div>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Executed</th>
                </tr>
              </thead>
              <tbody>
                {tests.map((t) => (
                  <tr key={t.id}>
                    <td>{t.name}</td>
                    <td><span className="pill pill-gray">{t.test_type}</span></td>
                    <td><span className={`pill ${t.status === 'passed' ? 'pill-green' : t.status === 'failed' ? 'pill-red' : 'pill-gray'}`}>{t.status}</span></td>
                    <td>{t.executed_at ? new Date(t.executed_at).toLocaleString() : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <h2 className="section-title">Related Validations ({validations.length})</h2>
      <div className="card">
        {validations.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-text">No validations found</div>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Table</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Variance</th>
                </tr>
              </thead>
              <tbody>
                {validations.map((v) => (
                  <tr key={v.id}>
                    <td>{v.table_name}</td>
                    <td><span className="pill pill-gray">{v.validation_type.replace('_', ' ')}</span></td>
                    <td><span className={`pill ${v.status === 'passed' ? 'pill-green' : v.status === 'failed' ? 'pill-red' : 'pill-gray'}`}>{v.status}</span></td>
                    <td>{v.variance_percentage !== null ? `${v.variance_percentage}%` : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Migration</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as MigrationStatus })}>
                  {MIGRATION_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Target Go Live</label>
                <input className="form-input" type="date" value={editForm.target_go_live || ''} onChange={(e) => setEditForm({ ...editForm, target_go_live: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Owner</label>
                <input className="form-input" value={editForm.owner || ''} onChange={(e) => setEditForm({ ...editForm, owner: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}