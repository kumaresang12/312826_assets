import { useState, useEffect } from 'react';
import DataTable, { type Column } from '../components/DataTable';
import { 
  get_migration_checklist, 
  get_services, 
  create_checklist_item, 
  update_checklist_item
} from '../api-client';
import type { 
  ChecklistItemResponse, 
  ChecklistItemRequest, 
  ChecklistItemListParams,
  ServiceResponse
} from '../types';
import { CHECKLIST_CATEGORY_OPTIONS, CHECKLIST_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';

function ChecklistPage() {
  const [checklist, setChecklist] = useState<ChecklistItemResponse[]>([]);
  const [services, setServices] = useState<ServiceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ChecklistItemListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingItem, setEditingItem] = useState<ChecklistItemResponse | null>(null);
  const [createForm, setCreateForm] = useState<ChecklistItemRequest>({
    service_id: '',
    category: 'monitoring',
    title: '',
    description: '',
    priority: 'medium',
    assignee: ''
  });
  const [editForm, setEditForm] = useState<ChecklistItemRequest | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    loadChecklist();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadInitialData = async () => {
    try {
      const [checklistData, servicesData] = await Promise.all([
        get_migration_checklist(),
        get_services()
      ]);
      setChecklist(checklistData);
      setServices(servicesData.results);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadChecklist = async () => {
    try {
      const data = await get_migration_checklist(filters);
      setChecklist(data);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newItem = await create_checklist_item(createForm);
      setChecklist(prev => [newItem, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        service_id: '',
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

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !editForm) return;
    
    try {
      const updatedItem = await update_checklist_item(editingItem.id, editForm);
      setChecklist(prev => prev.map(item => item.id === updatedItem.id ? updatedItem : item));
      setShowEditModal(false);
      setEditingItem(null);
      setEditForm(null);
      setToast('Checklist item updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (itemId: string, newStatus: string) => {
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

  const openEditModal = (item: ChecklistItemResponse) => {
    setEditingItem(item);
    setEditForm({
      service_id: item.service_id,
      category: item.category,
      title: item.title,
      description: item.description || '',
      priority: item.priority,
      assignee: item.assignee || ''
    });
    setShowEditModal(true);
  };

  const getServiceName = (serviceId: string) => {
    const service = services.find(s => s.id === serviceId);
    return service ? service.name : 'Unknown Service';
  };

  const handleCategoryFilter = (category: string, checked: boolean) => {
    setFilters(prev => {
      const currentCategories = prev.category || [];
      if (checked) {
        return { ...prev, category: [...currentCategories, category] };
      } else {
        return { ...prev, category: currentCategories.filter(c => c !== category) };
      }
    });
  };

  const columns: Column<ChecklistItemResponse>[] = [
    { key: 'title', header: 'Title' },
    {
      key: 'category',
      header: 'Category',
      render: (value) => <span className={`badge badge-${value}`}>{value}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          className="select"
          value={String(value)}
          onChange={(e) => handleStatusChange(row.id, e.target.value)}
        >
          {CHECKLIST_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (value) => <span className={`badge badge-${value}`}>{value}</span>
    },
    { key: 'assignee', header: 'Assignee' },
    {
      key: 'service_id',
      header: 'Service',
      render: (value) => getServiceName(String(value))
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button 
          className="btn btn-sm btn-secondary"
          onClick={() => openEditModal(row)}
        >
          Edit
        </button>
      )
    }
  ];

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Checklist</h1>
        <p className="page-description">Track production readiness items</p>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Service</label>
          <select 
            className="select"
            value={filters.service_id || ''}
            onChange={(e) => setFilters(prev => ({ 
              ...prev, 
              service_id: e.target.value || undefined 
            }))}
          >
            <option value="">All Services</option>
            {services.map(service => (
              <option key={service.id} value={service.id}>
                {service.name}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select 
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ 
              ...prev, 
              status: e.target.value as any || undefined 
            }))}
          >
            <option value="">All</option>
            {CHECKLIST_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>

        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Item
        </button>

        <button className="btn btn-secondary" onClick={() => loadChecklist()}>
          Refresh
        </button>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">
          <h3 className="card-title">Categories</h3>
        </div>
        <div className="checkbox-group">
          {CHECKLIST_CATEGORY_OPTIONS.map(category => (
            <div key={category} className="checkbox-item">
              <input
                type="checkbox"
                id={category}
                className="checkbox"
                checked={filters.category?.includes(category) || false}
                onChange={(e) => handleCategoryFilter(category, e.target.checked)}
              />
              <label htmlFor={category}>{category}</label>
            </div>
          ))}
        </div>
      </div>

      <DataTable data={checklist} columns={columns} />

      {showCreateModal && (
        <div className="modal" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Checklist Item</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label className="form-label">Service *</label>
                <select
                  className="form-select"
                  required
                  value={createForm.service_id}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, service_id: e.target.value }))}
                >
                  <option value="">Select Service</option>
                  {services.map(service => (
                    <option key={service.id} value={service.id}>
                      {service.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Category *</label>
                <select
                  className="form-select"
                  required
                  value={createForm.category}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, category: e.target.value as any }))}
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
                  value={createForm.title}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, title: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={createForm.description}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select
                  className="form-select"
                  value={createForm.priority}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, priority: e.target.value as any }))}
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
                  value={createForm.assignee}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, assignee: e.target.value }))}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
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

      {showEditModal && editForm && (
        <div className="modal" onClick={() => setShowEditModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Checklist Item</h2>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">Service *</label>
                <select
                  className="form-select"
                  required
                  value={editForm.service_id}
                  onChange={(e) => setEditForm(prev => prev ? { ...prev, service_id: e.target.value } : null)}
                >
                  {services.map(service => (
                    <option key={service.id} value={service.id}>
                      {service.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Category *</label>
                <select
                  className="form-select"
                  required
                  value={editForm.category}
                  onChange={(e) => setEditForm(prev => prev ? { ...prev, category: e.target.value as any } : null)}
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
                  value={editForm.title}
                  onChange={(e) => setEditForm(prev => prev ? { ...prev, title: e.target.value } : null)}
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
                <label className="form-label">Priority</label>
                <select
                  className="form-select"
                  value={editForm.priority}
                  onChange={(e) => setEditForm(prev => prev ? { ...prev, priority: e.target.value as any } : null)}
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
                  value={editForm.assignee}
                  onChange={(e) => setEditForm(prev => prev ? { ...prev, assignee: e.target.value } : null)}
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

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}

export default ChecklistPage;