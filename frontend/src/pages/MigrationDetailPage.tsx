import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import {
  get_migration,
  get_migration_summary,
  update_migration,
  list_validations,
  create_validation,
  update_validation,
  delete_validation,
  execute_validation,
  list_signoffs,
  create_signoff,
  update_signoff,
  delete_signoff
} from '../api-client';
import type {
  MigrationResponse,
  MigrationUpdate,
  MigrationSummary,
  ValidationResponse,
  ValidationCreate,
  ValidationUpdate,
  SignoffResponse,
  SignoffCreate,
  SignoffUpdate
} from '../types';
import {
  MIGRATION_STATUS_OPTIONS,
  VALIDATION_TEST_TYPE_OPTIONS,
  VALIDATION_STATUS_OPTIONS,
  SIGNOFF_TYPE_OPTIONS,
  SIGNOFF_DECISION_OPTIONS
} from '../types';

export default function MigrationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [migration, setMigration] = useState<MigrationResponse | null>(null);
  const [summary, setSummary] = useState<MigrationSummary | null>(null);
  const [validations, setValidations] = useState<ValidationResponse[]>([]);
  const [signoffs, setSignoffs] = useState<SignoffResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showEditMigration, setShowEditMigration] = useState(false);
  const [showValidationModal, setShowValidationModal] = useState(false);
  const [showSignoffModal, setShowSignoffModal] = useState(false);
  const [editValidation, setEditValidation] = useState<ValidationResponse | null>(null);
  const [editSignoff, setEditSignoff] = useState<SignoffResponse | null>(null);
  const [runningValidation, setRunningValidation] = useState<string | null>(null);
  const [migrationForm, setMigrationForm] = useState<MigrationUpdate>({});
  const [validationForm, setValidationForm] = useState<ValidationCreate>({
    migration_id: '',
    table_name: '',
    test_type: 'row_count',
    oracle_value: '',
    expected_threshold: undefined
  });
  const [signoffForm, setSignoffForm] = useState<SignoffCreate>({
    migration_id: '',
    signoff_type: 'technical',
    approver_name: '',
    approver_email: '',
    comments: ''
  });

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [mig, sum, vals, sigs] = await Promise.all([
        get_migration(id),
        get_migration_summary(id),
        list_validations({ migration_id: id }),
        list_signoffs({ migration_id: id })
      ]);
      setMigration(mig);
      setSummary(sum);
      setValidations(vals.items);
      setSignoffs(sigs.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const openEditMigration = () => {
    if (!migration) return;
    setMigrationForm({
      name: migration.name,
      description: migration.description,
      status: migration.status,
      schema_conversion_rate: migration.schema_conversion_rate,
      performance_variance_target: migration.performance_variance_target
    });
    setShowEditMigration(true);
  };

  const handleUpdateMigration = async () => {
    if (!id) return;
    try {
      await update_migration(id, migrationForm);
      showToast('Migration updated', 'success');
      setShowEditMigration(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const openCreateValidation = () => {
    setEditValidation(null);
    setValidationForm({
      migration_id: id || '',
      table_name: '',
      test_type: 'row_count',
      oracle_value: '',
      expected_threshold: undefined
    });
    setShowValidationModal(true);
  };

  const openEditValidation = (item: ValidationResponse) => {
    setEditValidation(item);
    setValidationForm({
      migration_id: item.migration_id,
      table_name: item.table_name,
      test_type: item.test_type,
      oracle_value: item.oracle_value,
      expected_threshold: item.expected_threshold
    });
    setShowValidationModal(true);
  };

  const handleSubmitValidation = async () => {
    try {
      if (editValidation) {
        const updateData: ValidationUpdate = {
          table_name: validationForm.table_name,
          test_type: validationForm.test_type,
          oracle_value: validationForm.oracle_value,
          expected_threshold: validationForm.expected_threshold
        };
        await update_validation(editValidation.id, updateData);
        showToast('Validation updated', 'success');
      } else {
        await create_validation(validationForm);
        showToast('Validation created', 'success');
      }
      setShowValidationModal(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleRunValidation = async (valId: string) => {
    setRunningValidation(valId);
    try {
      await execute_validation(valId);
      showToast('Validation executed', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setRunningValidation(null);
    }
  };

  const handleDeleteValidation = async (valId: string) => {
    if (!window.confirm('Delete this validation?')) return;
    try {
      await delete_validation(valId);
      showToast('Validation deleted', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const openCreateSignoff = () => {
    setEditSignoff(null);
    setSignoffForm({
      migration_id: id || '',
      signoff_type: 'technical',
      approver_name: '',
      approver_email: '',
      comments: ''
    });
    setShowSignoffModal(true);
  };

  const openEditSignoff = (item: SignoffResponse) => {
    setEditSignoff(item);
    setSignoffForm({
      migration_id: item.migration_id,
      signoff_type: item.signoff_type,
      approver_name: item.approver_name,
      approver_email: item.approver_email,
      comments: item.comments
    });
    setShowSignoffModal(true);
  };

  const handleSubmitSignoff = async () => {
    try {
      if (editSignoff) {
        const updateData: SignoffUpdate = {
          approver_name: signoffForm.approver_name,
          approver_email: signoffForm.approver_email,
          comments: signoffForm.comments
        };
        await update_signoff(editSignoff.id, updateData);
        showToast('Sign-off updated', 'success');
      } else {
        await create_signoff(signoffForm);
        showToast('Sign-off created', 'success');
      }
      setShowSignoffModal(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleSignoffDecision = async (sigId: string, decision: 'approved' | 'rejected') => {
    try {
      await update_signoff(sigId, { decision });
      showToast(`Sign-off ${decision}`, 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleDeleteSignoff = async (sigId: string) => {
    if (!window.confirm('Delete this sign-off?')) return;
    try {
      await delete_signoff(sigId);
      showToast('Sign-off deleted', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green',
      failed: 'pill-red', rolled_back: 'pill-orange', running: 'pill-blue', passed: 'pill-green'
    };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };

  const getTestTypePill = (type: string) => {
    const colors: Record<string, string> = {
      row_count: 'pill-indigo', checksum: 'pill-purple', constraint: 'pill-cyan',
      referential_integrity: 'pill-teal', performance: 'pill-amber', functional: 'pill-pink'
    };
    return <span className={`pill ${colors[type] || 'pill-gray'}`}>{type.replace('_', ' ')}</span>;
  };

  const getSignoffTypePill = (type: string) => {
    const colors: Record<string, string> = {
      technical: 'pill-blue', qa: 'pill-green', uat: 'pill-orange', go_nogo: 'pill-red'
    };
    return <span className={`pill ${colors[type] || 'pill-gray'}`}>{type.replace('_', ' ')}</span>;
  };

  const getDecisionPill = (decision: string) => {
    const colors: Record<string, string> = { pending: 'pill-gray', approved: 'pill-green', rejected: 'pill-red' };
    return <span className={`pill ${colors[decision] || 'pill-gray'}`}>{decision}</span>;
  };

  const validationColumns: Column<ValidationResponse>[] = [
    { key: 'table_name', header: 'Table' },
    { key: 'test_type', header: 'Test Type', render: (v) => getTestTypePill(String(v)) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(String(v)) },
    { key: 'oracle_value', header: 'Oracle', render: (v) => v || '-' },
    { key: 'postgres_value', header: 'Postgres', render: (v) => v || '-' },
    { key: 'variance_percent', header: 'Variance', render: (v) => (v !== null && v !== undefined ? `${v}%` : '-') },
    { key: 'executed_at', header: 'Executed', render: (v) => v ? new Date(String(v)).toLocaleString() : '-' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            className="btn btn-sm btn-primary"
            onClick={() => handleRunValidation(row.id)}
            disabled={runningValidation === row.id}
          >
            {runningValidation === row.id ? 'Running...' : 'Run'}
          </button>
          <button className="btn-icon" onClick={() => openEditValidation(row)} title="Edit">✏️</button>
          <button className="btn-icon" onClick={() => handleDeleteValidation(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];

  const signoffColumns: Column<SignoffResponse>[] = [
    { key: 'signoff_type', header: 'Type', render: (v) => getSignoffTypePill(String(v)) },
    { key: 'approver_name', header: 'Approver' },
    { key: 'decision', header: 'Decision', render: (v) => getDecisionPill(String(v)) },
    { key: 'signed_at', header: 'Signed At', render: (v) => v ? new Date(String(v)).toLocaleString() : '-' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          {row.decision === 'pending' && (
            <>
              <button className="btn btn-sm btn-success" onClick={() => handleSignoffDecision(row.id, 'approved')}>Approve</button>
              <button className="btn btn-sm btn-danger" onClick={() => handleSignoffDecision(row.id, 'rejected')}>Reject</button>
            </>
          )}
          <button className="btn-icon" onClick={() => openEditSignoff(row)} title="Edit">✏️</button>
          <button className="btn-icon" onClick={() => handleDeleteSignoff(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];

  if (loading) {
    return <div className="loading"><div className="spinner"></div>Loading...</div>;
  }

  if (!migration) {
    return <div className="empty-state"><div className="empty-state-title">Migration not found</div></div>;
  }

  return (
    <div>
      <a className="back-link" onClick={() => navigate('/migrations')} style={{ cursor: 'pointer' }}>← Back to Migrations</a>
      <div className="page-header">
        <h1 className="page-title">{migration.name}</h1>
        <button className="btn btn-secondary" onClick={openEditMigration}>Edit Migration</button>
      </div>
      {summary && (
        <div className="summary-grid">
          <div className="summary-card">
            <div className="summary-card-label">Total Validations</div>
            <div className="summary-card-value info">{summary.total_validations}</div>
          </div>
          <div className="summary-card">
            <div className="summary-card-label">Passed</div>
            <div className="summary-card-value success">{summary.passed_validations}</div>
          </div>
          <div className="summary-card">
            <div className="summary-card-label">Failed</div>
            <div className="summary-card-value error">{summary.failed_validations}</div>
          </div>
          <div className="summary-card">
            <div className="summary-card-label">Pending</div>
            <div className="summary-card-value warning">{summary.pending_validations}</div>
          </div>
          <div className="summary-card">
            <div className="summary-card-label">Sign-offs Approved</div>
            <div className="summary-card-value success">{summary.approved_signoffs}/{summary.total_signoffs}</div>
          </div>
          <div className="summary-card">
            <div className="summary-card-label">Ready for Go</div>
            <div className={`summary-card-value ${summary.is_ready_for_go ? 'success' : 'error'}`}>
              {summary.is_ready_for_go ? 'Yes ✓' : 'No ✗'}
            </div>
          </div>
        </div>
      )}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Source Database</div>
              <div className="detail-value">{migration.source_database}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Target Database</div>
              <div className="detail-value">{migration.target_database}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">{getStatusPill(migration.status)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Schema Conversion Rate</div>
              <div className="detail-value">{migration.schema_conversion_rate ?? '-'}%</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Performance Variance Target</div>
              <div className="detail-value">{migration.performance_variance_target ?? '-'}%</div>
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
      <div className="detail-section">
        <div className="detail-section-title">
          <span>Validations</span>
          <button className="btn btn-primary btn-sm" onClick={openCreateValidation}>+ Add Validation</button>
        </div>
        <div className="card">
          <DataTable data={validations} columns={validationColumns} keyField="id" />
        </div>
      </div>
      <div className="detail-section">
        <div className="detail-section-title">
          <span>Sign-offs</span>
          <button className="btn btn-primary btn-sm" onClick={openCreateSignoff}>+ Add Sign-off</button>
        </div>
        <div className="card">
          <DataTable data={signoffs} columns={signoffColumns} keyField="id" />
        </div>
      </div>
      {showEditMigration && (
        <div className="modal-overlay" onClick={() => setShowEditMigration(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Migration</h2>
              <button className="btn-icon" onClick={() => setShowEditMigration(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input type="text" className="input form-input" value={migrationForm.name || ''} onChange={e => setMigrationForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="input form-input textarea" value={migrationForm.description || ''} onChange={e => setMigrationForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="select form-input" value={migrationForm.status || ''} onChange={e => setMigrationForm(f => ({ ...f, status: e.target.value as MigrationUpdate['status'] }))}>
                  {MIGRATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Schema Conversion Rate (%)</label>
                <input type="number" className="input form-input" min="0" max="100" value={migrationForm.schema_conversion_rate ?? ''} onChange={e => setMigrationForm(f => ({ ...f, schema_conversion_rate: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Performance Variance Target (%)</label>
                <input type="number" className="input form-input" min="0" max="100" value={migrationForm.performance_variance_target ?? ''} onChange={e => setMigrationForm(f => ({ ...f, performance_variance_target: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditMigration(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateMigration}>Update</button>
            </div>
          </div>
        </div>
      )}
      {showValidationModal && (
        <div className="modal-overlay" onClick={() => setShowValidationModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editValidation ? 'Edit Validation' : 'New Validation'}</h2>
              <button className="btn-icon" onClick={() => setShowValidationModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Table Name <span className="required">*</span></label>
                <input type="text" className="input form-input" value={validationForm.table_name} onChange={e => setValidationForm(f => ({ ...f, table_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Test Type <span className="required">*</span></label>
                <select className="select form-input" value={validationForm.test_type} onChange={e => setValidationForm(f => ({ ...f, test_type: e.target.value as ValidationCreate['test_type'] }))}>
                  {VALIDATION_TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Oracle Value</label>
                <input type="text" className="input form-input" value={validationForm.oracle_value || ''} onChange={e => setValidationForm(f => ({ ...f, oracle_value: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Expected Threshold</label>
                <input type="number" className="input form-input" min="0" value={validationForm.expected_threshold ?? ''} onChange={e => setValidationForm(f => ({ ...f, expected_threshold: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowValidationModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmitValidation}>{editValidation ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showSignoffModal && (
        <div className="modal-overlay" onClick={() => setShowSignoffModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editSignoff ? 'Edit Sign-off' : 'New Sign-off'}</h2>
              <button className="btn-icon" onClick={() => setShowSignoffModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {!editSignoff && (
                <div className="form-group">
                  <label className="form-label">Sign-off Type <span className="required">*</span></label>
                  <select className="select form-input" value={signoffForm.signoff_type} onChange={e => setSignoffForm(f => ({ ...f, signoff_type: e.target.value as SignoffCreate['signoff_type'] }))}>
                    {SIGNOFF_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Approver Name <span className="required">*</span></label>
                <input type="text" className="input form-input" value={signoffForm.approver_name} onChange={e => setSignoffForm(f => ({ ...f, approver_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Approver Email</label>
                <input type="email" className="input form-input" value={signoffForm.approver_email || ''} onChange={e => setSignoffForm(f => ({ ...f, approver_email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Comments</label>
                <textarea className="input form-input textarea" value={signoffForm.comments || ''} onChange={e => setSignoffForm(f => ({ ...f, comments: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowSignoffModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmitSignoff}>{editSignoff ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}>{toast.message}</div>}
    </div>
  );
}