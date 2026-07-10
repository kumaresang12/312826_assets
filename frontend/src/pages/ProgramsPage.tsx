import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import type { ProgramResponse, ProgramListParams, ProgramCreateRequest, ProgramUpdateRequest } from '../types'
import { get_programs, create_program, update_program, delete_program } from '../api-client'
import { PROGRAM_CATEGORY_OPTIONS } from '../types'

export default function ProgramsPage() {
  const [programs, setPrograms] = useState<ProgramResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingProgram, setEditingProgram] = useState<ProgramResponse | null>(null);
  const [filters, setFilters] = useState<ProgramListParams>({});
  const [createForm, setCreateForm] = useState<ProgramCreateRequest>({
    name: '',
    category: 'undergraduate',
    duration_months: 12,
    tuition_amount: 0
  });
  const [editForm, setEditForm] = useState<ProgramUpdateRequest | null>(null);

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
      const response = await get_programs(filters);
      setPrograms(response.data);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    try {
      const newProgram = await create_program(createForm);
      setPrograms([newProgram, ...programs]);
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        category: 'undergraduate',
        duration_months: 12,
        tuition_amount: 0
      });
      setToast('Program created successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEdit = (program: ProgramResponse) => {
    setEditingProgram(program);
    setEditForm({
      name: program.name,
      description: program.description || '',
      category: program.category,
      duration_months: program.duration_months,
      tuition_amount: program.tuition_amount,
      requirements: program.requirements || [],
      is_active: program.is_active
    });
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    if (!editingProgram || !editForm) return;
    try {
      const updatedProgram = await update_program(editingProgram.id, editForm);
      setPrograms(programs.map(p => p.id === editingProgram.id ? updatedProgram : p));
      setShowEditModal(false);
      setEditingProgram(null);
      setEditForm(null);
      setToast('Program updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this program?')) return;
    try {
      await delete_program(id);
      setPrograms(programs.filter(p => p.id !== id));
      setToast('Program deleted successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleToggleActive = async (program: ProgramResponse) => {
    try {
      const updatedProgram = await update_program(program.id, { is_active: !program.is_active });
      setPrograms(programs.map(p => p.id === program.id ? updatedProgram : p));
      setToast(`Program ${updatedProgram.is_active ? 'activated' : 'deactivated'}`);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleCategoryFilter = (category: string) => {
    const currentCategories = filters.category || [];
    const newCategories = currentCategories.includes(category as any)
      ? currentCategories.filter(c => c !== category)
      : [...currentCategories, category as any];
    setFilters({ ...filters, category: newCategories.length ? newCategories : undefined });
  };

  const columns: Column<ProgramResponse>[] = [
    {
      key: 'name',
      header: 'Program Name',
    },
    {
      key: 'category',
      header: 'Category',
      render: (value) => (
        <span className={`category-badge category-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'duration_months',
      header: 'Duration (Months)',
    },
    {
      key: 'tuition_amount',
      header: 'Tuition',
      render: (value) => `$${Number(value).toLocaleString()}`
    },
    {
      key: 'is_active',
      header: 'Status',
      render: (value, row) => (
        <button
          className={`btn btn-sm ${value ? 'btn-success' : 'btn-secondary'}`}
          onClick={() => handleToggleActive(row)}
        >
          {value ? 'Active' : 'Inactive'}
        </button>
      )
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => handleEdit(row)}
          >
            Edit
          </button>
          <button
            className="btn btn-error btn-sm"
            onClick={() => handleDelete(row.id)}
          >
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Programs</h1>
        <p className="page-description">Manage academic programs and offerings</p>
      </div>

      <div className="filters-section">
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Search</label>
            <input
              type="text"
              className="form-input"
              placeholder="Search programs..."
              value={filters.search || ''}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Category</label>
            <div className="checkbox-group">
              {PROGRAM_CATEGORY_OPTIONS.map(category => (
                <label key={category} className="form-checkbox">
                  <input
                    type="checkbox"
                    checked={(filters.category || []).includes(category)}
                    onChange={() => handleCategoryFilter(category)}
                  />
                  {category}
                </label>
              ))}
            </div>
          </div>
          <div className="form-group">
            <label className="form-checkbox">
              <input
                type="checkbox"
                checked={filters.active === true}
                onChange={(e) => setFilters({ ...filters, active: e.target.checked ? true : undefined })}
              />
              Active programs only
            </label>
          </div>
          <div className="form-group">
            <label className="form-label">&nbsp;</label>
            <button
              className="btn btn-primary"
              onClick={() => setShowCreateModal(true)}
            >
              + Add Program
            </button>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">All Programs</h2>
          <button
            className="btn btn-secondary"
            onClick={loadData}
          >
            Refresh
          </button>
        </div>
        <div className="card-content">
          <DataTable
            data={programs}
            columns={columns}
            loading={loading}
            emptyMessage="No programs found"
          />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Program</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-content">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Program Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.name}
                    onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                    maxLength={100}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    rows={3}
                    value={createForm.description || ''}
                    onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                    maxLength={1000}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select
                    className="form-select"
                    value={createForm.category}
                    onChange={(e) => setCreateForm({ ...createForm, category: e.target.value as any })}
                  >
                    {PROGRAM_CATEGORY_OPTIONS.map(category => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Duration (Months) *</label>
                  <input
                    type="number"
                    min="1"
                    className="form-input"
                    value={createForm.duration_months}
                    onChange={(e) => setCreateForm({ ...createForm, duration_months: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Tuition Amount *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className="form-input"
                    value={createForm.tuition_amount}
                    onChange={(e) => setCreateForm({ ...createForm, tuition_amount: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-checkbox">
                    <input
                      type="checkbox"
                      checked={createForm.is_active !== false}
                      onChange={(e) => setCreateForm({ ...createForm, is_active: e.target.checked })}
                    />
                    Active program
                  </label>
                </div>
              </div>
            </div>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleCreate}>
                Create Program
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Program</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-content">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Program Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.name || ''}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    maxLength={100}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    rows={3}
                    value={editForm.description || ''}
                    onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                    maxLength={1000}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="form-select"
                    value={editForm.category || ''}
                    onChange={(e) => setEditForm({ ...editForm, category: e.target.value as any })}
                  >
                    {PROGRAM_CATEGORY_OPTIONS.map(category => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Duration (Months)</label>
                  <input
                    type="number"
                    min="1"
                    className="form-input"
                    value={editForm.duration_months || ''}
                    onChange={(e) => setEditForm({ ...editForm, duration_months: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Tuition Amount</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className="form-input"
                    value={editForm.tuition_amount || ''}
                    onChange={(e) => setEditForm({ ...editForm, tuition_amount: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-checkbox">
                    <input
                      type="checkbox"
                      checked={editForm.is_active !== false}
                      onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })}
                    />
                    Active program
                  </label>
                </div>
              </div>
            </div>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleUpdate}>
                Update Program
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') || toast.includes('Failed') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}