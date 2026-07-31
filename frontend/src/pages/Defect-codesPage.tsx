import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_defect_codes, create_defect_code, update_defect_code, delete_defect_code } from '../api-client';
import type { DefectCodeResponse, DefectCodeCreate, DefectCodeUpdate, DefectCodeListParams } from '../types';
import { DEFECT_CATEGORY_OPTIONS } from '../types';

export default function DefectCodesPage() {
  const [items, setItems] = useState<DefectCodeResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DefectCodeListParams>({ category: '', is_active: undefined });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<DefectCodeResponse | null>(null);
  const [createForm, setCreateForm] = useState<DefectCodeCreate>({ code: '', description: '', category: 'Assembly', is_active: true });
  const [editForm, setEditForm] = useState<DefectCodeUpdate>({});

  const loadData = async (params: DefectCodeListParams = filters) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_defect_codes(params);
      setItems(res.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof DefectCodeListParams, value: string) => {
    if (key === 'is_active') {
      setFilters(prev => ({ ...prev, is_active: value === '' ? undefined : value === 'true' }));
    } else {
      setFilters(prev => ({ ...prev, [key]: value }));
    }
  };

  const handleCreate = async () => {
    try {
      await create_defect_code(createForm);
      setShowCreateModal(false);
      setCreateForm({ code: '', description: '', category: 'Assembly', is_active: true });
      setToast('Defect code created');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEdit = async () => {
    if (!selectedItem) return;
    try {
      await update_defect_code(selectedItem.id, editForm);
      setShowEditModal(false);
      setToast('Defect code updated');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (item: DefectCodeResponse) => {
    if (!window.confirm(`Delete defect code ${item.code}?`)) return;
    try {
      await delete_defect_code(item.id);
      setToast('Defect code deleted');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEditModal = (item: DefectCodeResponse) => {
    setSelectedItem(item);
    setEditForm({ description: item.description, category: item.category, is_active: item.is_active });
    setShowEditModal(true);
  };

  const getCategoryClass = (c: string) => {
    switch (c) {
      case 'Assembly': return 'pill-blue';
      case 'Material': return 'pill-orange';
      case 'Cosmetic': return 'pill-purple';
      default: return 'pill-gray';
    }
  };

  const columns: Column<DefectCodeResponse>[] = [
    { key: 'code', header: 'Code' },
    { key: 'description', header: 'Description' },
    { key: 'category', header: 'Category', render: (v) => <span className={`pill ${getCategoryClass(String(v))}`}>{String(v)}</span> },
    { key: 'is_active', header: 'Status', render: (v) => <span className={`pill ${v ? 'pill-green' : 'pill-gray'}`}>{v ? 'Active' : 'Inactive'}</span> }
  ];

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <span className="card-title">Defect Codes</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="icon-btn" onClick={() => loadData()} title="Refresh">
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M4 4v5h5M20 20v-5h-5"/><path d="M20.49 9A9 9 0 005.64 5.64L4 4m16 16l-1.64-1.64A9 9 0 019 20.49"/></svg>
            </button>
            <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Defect Code</button>
          </div>
        </div>
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Category</label>
              <select value={filters.category || ''} onChange={(e) => handleFilterChange('category', e.target.value)}>
                <option value="">All</option>
                {DEFECT_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={(e) => handleFilterChange('is_active', e.target.value)}>
                <option value="">All</option>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>
          </div>
          {loading ? <div className="loading">Loading...</div> : error ? <div className="error">{error}</div> : (
            <DataTable<DefectCodeResponse>
              data={items}
              columns={columns}
              emptyMessage="No defect codes defined"
              actions={(row) => (
                <>
                  <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">
                    <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                  </button>
                  <button className="icon-btn" onClick={() => handleDelete(row)} title="Delete">
                    <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
                  </button>
                </>
              )}
            />
          )}
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">New Defect Code</span>
              <button className="icon-btn" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Code</label>
                  <input className="form-input" value={createForm.code} onChange={(e) => setCreateForm({ ...createForm, code: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Category</label>
                  <select className="form-input" value={createForm.category} onChange={(e) => setCreateForm({ ...createForm, category: e.target.value as typeof DEFECT_CATEGORY_OPTIONS[number] })}>
                    {DEFECT_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Description</label>
                <input className="form-input" value={createForm.description} onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input type="checkbox" checked={createForm.is_active} onChange={(e) => setCreateForm({ ...createForm, is_active: e.target.checked })} />
                  Active
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Create</button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && selectedItem && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Defect Code</span>
              <button className="icon-btn" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Description</label>
                <input className="form-input" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select className="form-input" value={editForm.category || ''} onChange={(e) => setEditForm({ ...editForm, category: e.target.value as typeof DEFECT_CATEGORY_OPTIONS[number] })}>
                  {DEFECT_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input type="checkbox" checked={editForm.is_active ?? true} onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })} />
                  Active
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}