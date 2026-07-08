import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import DataTable, { type Column } from '../components/DataTable';
import { 
  get_service, 
  update_service, 
  get_validation_tests, 
  create_validation_test, 
  execute_validation_test,
  get_migration_checklist,
  create_checklist_item,
  update_checklist_item
} from '../api-client';
import type { 
  ServiceResponse, 
  ServiceRequest, 
  ValidationTestResponse, 
  ValidationTestRequest,
  ChecklistItemResponse,
  ChecklistItemRequest
} from '../types';
import { TEST_TYPE_OPTIONS, CHECKLIST_CATEGORY_OPTIONS, PRIORITY_OPTIONS } from '../types';

function ServiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [service, setService] = useState<ServiceResponse | null>(null);
  const [tests, setTests] = useState<ValidationTestResponse[]>([]);
  const [checklist, setChecklist] = useState<ChecklistItemResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showTestModal, setShowTestModal] = useState(false);
  const [showChecklistModal, setShowChecklistModal] = useState(false);
  const [editForm, setEditForm] = useState<ServiceRequest | null>(null);
  const [testForm, setTestForm] = useState<ValidationTestRequest>({
    service_id: '',
    test_type: 'authentication',
    name: '',
    description: '',
    test_configuration: {}
  });
  const [checklistForm, setChecklistForm] = useState<ChecklistItemRequest>({
    service_id: '',
    category: 'monitoring',
    title: '',
    description: '',
    priority: 'medium',
    assignee: ''
  });
  const [executingTests, setExecutingTests] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadData();
    }
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadData = async () => {
    if (!id) return;
    
    try {
      const [serviceData, testsData, checklistData] = await Promise.all([
        get_service(id),
        get_validation_tests({ service_id: id }),
        get_migration_checklist({ service_id: id })
      ]);
      
      setService(serviceData);
      setTests(testsData.results);
      setChecklist(checklistData);
      
      setTestForm(prev => ({ ...prev, service_id: id }));
      setChecklistForm(prev => ({ ...prev, service_id: id }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!service || !editForm || !id) return;
    
    try {
      const updatedService = await update_service(id, editForm);
      setService(updatedService);
      setShowEditModal(false);
      setEditForm(null);
      setToast('Service updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleTestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newTest = await create_validation_test(testForm);
      setTests(prev => [newTest, ...prev]);
      setShowTestModal(false);
      setTestForm({
        service_id: id || '',
        test_type: 'authentication',
        name: '',
        description: '',
        test_configuration: {}
      });
      setToast('Test created successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleChecklistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newItem = await create_checklist_item(checklistForm);
      setChecklist(prev => [newItem, ...prev]);
      setShowChecklistModal(false);
      setChecklistForm({
        service_id: id || '',
        category: 'monitoring',
        title: '',
        description: '',
        priority: 'medium',
        assignee: ''
      });
      setToast('Checklist item created successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleExecuteTest = async (testId: string) => {
    setExecutingTests(prev => new Set([...prev, testId]));
    try {
      const updatedTest = await execute_validation_test(testId);
      setTests(prev => prev.map(t => t.id === testId ? updatedTest : t));
      setToast('Test execution started');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setExecutingTests(prev => {
        const newSet = new Set(prev);
        newSet.delete(testId);
        return newSet;
      });
    }
  };

  const handleChecklistStatusChange = async (itemId: string, newStatus: string) => {
    const item = checklist.find(c => c.id === itemId);
    if (!item) return;

    try {
      const updatedItem = await update_checklist_item(itemId, {
        service_id: item.service_id,
        category: item.category,
        title: item.title,
        description: item.description || '',
        priority: item.priority,
        assignee: item.assignee || ''
      });
      setChecklist(prev => prev.map(c => c.id === itemId ? updatedItem : c));
      setToast('Status updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEditModal = () => {
    if (!service) return;
    setEditForm({
      name: service.name,
      description: service.description || '',
      complexity: service.complexity,
      java_framework: service.java_framework,
      target_framework: service.target_framework,
      repository_url: service.repository_url || '',
      dependencies: service.dependencies,
      migration_notes: service.migration_notes || ''
    });
    setShowEditModal(true);
  };

  const testColumns: Column<ValidationTestResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'test_type',
      header: 'Type',
      render: (value) => <span className={`badge badge-${value}`}>{String(value)}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`badge badge-${value}`}>{String(value)}</span>
    },
    {
      key: 'execution_time_ms',
      header: 'Duration',
      render: (value) => value ? `${value}ms` : '-'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button 
          className="btn btn-sm btn-primary"
          onClick={() => handleExecuteTest(row.id)}
          disabled={executingTests.has(row.id) || row.status === 'running'}
        >
          {executingTests.has(row.id) ? 'Executing...' : 'Execute'}
        </button>
      )
    }
  ];

  const checklistColumns: Column<ChecklistItemResponse>[] = [
    { key: 'title', header: 'Title' },
    {
      key: 'category',
      header: 'Category',
      render: (value) => <span className={`badge badge-${value}`}>{String(value)}</span>
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (value) => <span className={`badge badge-${value}`}>{String(value)}</span>
    },
    { key: 'assignee', header: 'Assignee' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          className="select"
          value={String(value)}
          onChange={(e) => handleChecklistStatusChange(row.id, e.target.value)}
        >
          <option value="pending">Pending</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
        </select>
      )
    }
  ];

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">Error: {error}</div>;
  if (!service) return <div className="error">Service not found</div>;

  return (
    <div>
      <Link to="/services" className="back-btn">
        ← Back to Services
      </Link>

      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 className="page-title">{service.name}</h1>
            <p className="page-description">{service.description || 'No description provided'}</p>
          </div>
          <button className="btn btn-primary" onClick={openEditModal}>
            Edit Service
          </button>
        </div>
      </div>

      <div className="detail-section">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Service Details</h2>
          </div>
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">
                <span className={`badge badge-${service.status}`}>{service.status}</span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Complexity</div>
              <div className="detail-value">
                <span className={`badge badge-${service.complexity}`}>{service.complexity}</span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Progress</div>
              <div className="detail-value">{service.progress_percentage}%</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Java Framework</div>
              <div className="detail-value">{service.java_framework}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Target Framework</div>
              <div className="detail-value">{service.target_framework}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Repository</div>
              <div className="detail-value">
                {service.repository_url ? (
                  <a href={service.repository_url} target="_blank" rel="noopener noreferrer">
                    {service.repository_url}
                  </a>
                ) : 'Not provided'}
              </div>
            </div>
          </div>
          {service.migration_notes && (
            <div style={{ marginTop: '1rem' }}>
              <div className="detail-label">Migration Notes</div>
              <div className="detail-value">{service.migration_notes}</div>
            </div>
          )}
        </div>
      </div>

      <div className="detail-section">
        <div className="card">
          <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 className="card-title">Validation Tests</h2>
            <button className="btn btn-primary" onClick={() => setShowTestModal(true)}>
              + Add Test
            </button>
          </div>
          <DataTable data={tests} columns={testColumns} />
        </div>
      </div>

      <div className="detail-section">
        <div className="card">
          <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 className="card-title">Migration Checklist</h2>
            <button className="btn btn-primary" onClick={() => setShowChecklistModal(true)}>
              + Add Item
            </button>
          </div>
          <DataTable data={checklist} columns={checklistColumns} />
        </div>
      </div>

      {showEditModal && editForm && (
        <div className="modal" onClick={() => setShowEditModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Service</h2>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm(prev => prev ? { ...prev, name: e.target.value } : null)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={editForm.description}
                  onChange={(e) => setEditForm(prev => prev ? { ...prev, description: e.target.value } : null)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Migration Notes</label>
                <textarea
                  className="form-textarea"
                  value={editForm.migration_notes}
                  onChange={(e) => setEditForm(prev => prev ? { ...prev, migration_notes: e.target.value } : null)}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showTestModal && (
        <div className="modal" onClick={() => setShowTestModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Validation Test</h2>
            </div>
            <form onSubmit={handleTestSubmit}>
              <div className="form-group">
                <label className="form-label">Test Type *</label>
                <select
                  className="form-select"
                  required
                  value={testForm.test_type}
                  onChange={(e) => setTestForm(prev => ({ ...prev, test_type: e.target.value as any }))}
                >
                  {TEST_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={testForm.name}
                  onChange={(e) => setTestForm(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={testForm.description}
                  onChange={(e) => setTestForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowTestModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showChecklistModal && (
        <div className="modal" onClick={() => setShowChecklistModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Checklist Item</h2>
            </div>
            <form onSubmit={handleChecklistSubmit}>
              <div className="form-group">
                <label className="form-label">Category *</label>
                <select
                  className="form-select"
                  required
                  value={checklistForm.category}
                  onChange={(e) => setChecklistForm(prev => ({ ...prev, category: e.target.value as any }))}
                >
                  {CHECKLIST_CATEGORY_OPTIONS.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={checklistForm.title}
                  onChange={(e) => setChecklistForm(prev => ({ ...prev, title: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={checklistForm.description}
                  onChange={(e) => setChecklistForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select
                  className="form-select"
                  value={checklistForm.priority}
                  onChange={(e) => setChecklistForm(prev => ({ ...prev, priority: e.target.value as any }))}
                >
                  {PRIORITY_OPTIONS.map(p => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input
                  type="text"
                  className="form-input"
                  value={checklistForm.assignee}
                  onChange={(e) => setChecklistForm(prev => ({ ...prev, assignee: e.target.value }))}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowChecklistModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}

export default ServiceDetailPage;