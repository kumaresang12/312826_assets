import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_training_modules, create_training_module, update_training_module } from '../api-client';
import type { TrainingModuleResponse, TrainingModuleRequest, TrainingModuleListParams, ModuleType } from '../types';
import { MODULE_TYPE_OPTIONS } from '../types';

export default function TrainingModulesPage() {
  const [modules, setModules] = useState<TrainingModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TrainingModuleListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState<TrainingModuleRequest>({
    title: '',
    description: '',
    module_type: 'MANDATORY',
    department: '',
    estimated_hours: 1,
    materials_url: '',
    is_active: true
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadModules = async (params: TrainingModuleListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_training_modules(params);
      setModules(response.items);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadModules(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof TrainingModuleListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create_training_module(createForm);
      setShowCreateModal(false);
      setCreateForm({
        title: '',
        description: '',
        module_type: 'MANDATORY',
        department: '',
        estimated_hours: 1,
        materials_url: '',
        is_active: true
      });
      setToast('Training module created successfully');
      loadModules(filters);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleToggleActive = async (module: TrainingModuleResponse) => {
    try {
      await update_training_module(module.id, {
        ...module,
        is_active: !module.is_active
      });
      setToast('Module status updated');
      loadModules(filters);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const columns: Column<TrainingModuleResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'module_type', header: 'Type' },
    { key: 'department', header: 'Department' },
    { 
      key: 'estimated_hours', 
      header: 'Hours',
      render: (value) => `${value} hrs`
    },
    { key: 'total_assignments', header: 'Total Assignments' },
    { key: 'completed_assignments', header: 'Completed' },
    { 
      key: 'is_active', 
      header: 'Active',
      render: (value, row) => (
        <button
          className={`btn btn-sm ${value ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => handleToggleActive(row)}
        >
          {value ? 'Active' : 'Inactive'}
        </button>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1>Training Modules</h1>
        <p>Manage training content and modules</p>
      </div>

      <div className="filters-section">
        <div className="filters-header">
          <h3>Filters</h3>
        </div>
        <div className="filters-grid">
          <div className="form-group">
            <label>Module Type</label>
            <select
              className="form-control"
              value={filters.module_type || ''}
              onChange={(e) => handleFilterChange('module_type', e.target.value)}
            >
              <option value="">All Types</option>
              {MODULE_TYPE_OPTIONS.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Department</label>
            <input
              type="text"
              className="form-control"
              placeholder="Department"
              value={filters.department || ''}
              onChange={(e) => handleFilterChange('department', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label></label>
            <button
              className="btn btn-primary"
              onClick={() => setShowCreateModal(true)}
            >
              + Create Module
            </button>
          </div>
        </div>
      </div>

      <DataTable
        data={modules}
        columns={columns}
        loading={loading}
        emptyMessage="No training modules found"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Create Training Module</h2>
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label>Title*</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      value={createForm.title}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, title: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label>Description</label>
                    <textarea
                      className="form-control"
                      rows={3}
                      value={createForm.description || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label>Module Type*</label>
                    <select
                      className="form-control"
                      required
                      value={createForm.module_type}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, module_type: e.target.value as ModuleType }))}
                    >
                      {MODULE_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Department</label>
                    <input
                      type="text"
                      className="form-control"
                      value={createForm.department || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, department: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label>Estimated Hours</label>
                    <input
                      type="number"
                      className="form-control"
                      min="0.1"
                      step="0.1"
                      value={createForm.estimated_hours || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, estimated_hours: Number(e.target.value) }))}
                    />
                  </div>
                  <div className="form-group">
                    <label>Materials URL</label>
                    <input
                      type="url"
                      className="form-control"
                      value={createForm.materials_url || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, materials_url: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label>
                      <input
                        type="checkbox"
                        className="checkbox"
                        checked={createForm.is_active || false}
                        onChange={(e) => setCreateForm(prev => ({ ...prev, is_active: e.target.checked }))}
                      />
                      Active
                    </label>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Module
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