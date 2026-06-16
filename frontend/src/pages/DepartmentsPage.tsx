import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_departments, create_department, update_department, delete_department } from '../api-client';
import type { DepartmentResponse, DepartmentCreate, DepartmentUpdate, DepartmentListParams } from '../types';
const DepartmentsPage: React.FC = () => {
  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<DepartmentListParams>({ page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<DepartmentResponse | null>(null);
  const [form, setForm] = useState<DepartmentCreate>({ name: '', code: '', head_name: '', description: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_departments(filters);
      setDepartments(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300));
  };
  const openCreateModal = () => {
    setEditingDept(null);
    setForm({ name: '', code: '', head_name: '', description: '' });
    setModalOpen(true);
  };
  const openEditModal = (dept: DepartmentResponse) => {
    setEditingDept(dept);
    setForm({ name: dept.name, code: dept.code, head_name: dept.head_name, description: dept.description });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingDept) {
        const updateData: DepartmentUpdate = { ...form };
        await update_department(editingDept.id, updateData);
        showToast('Department updated successfully', 'success');
      } else {
        await create_department(form);
        showToast('Department created successfully', 'success');
      }
      setModalOpen(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (dept: DepartmentResponse) => {
    if (!window.confirm(`Delete department ${dept.name}?`)) return;
    try {
      await delete_department(dept.id);
      showToast('Department deleted successfully', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<DepartmentResponse>[] = [
    { key: 'code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'head_name', header: 'Head' },
    { key: 'student_count', header: 'Students' },
    { key: 'course_count', header: 'Courses' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn-icon" onClick={(e) => { e.stopPropagation(); openEditModal(row); }} title="Edit">✏️</button>
        <button className="btn-icon danger" onClick={(e) => { e.stopPropagation(); handleDelete(row); }} title="Delete">🗑</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Departments</h1>
          <p className="page-subtitle">{total} departments total</p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Department</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="input search-input" placeholder="Search departments..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
      </div>
      <DataTable<DepartmentResponse> data={departments} columns={columns} loading={loading} emptyMessage="No departments found" />
      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">Showing {departments.length} of {total} departments</span>
          <div className="pagination-controls">
            <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
            {[...Array(Math.min(5, totalPages))].map((_, i) => {
              const pageNum = i + 1;
              return <button key={pageNum} className={`pagination-btn ${filters.page === pageNum ? 'active' : ''}`} onClick={() => setFilters(f => ({ ...f, page: pageNum }))}>{pageNum}</button>;
            })}
            <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingDept ? 'Edit Department' : 'Add Department'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Name <span className="required">*</span></label>
                    <input type="text" className="form-input" required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Code <span className="required">*</span></label>
                    <input type="text" className="form-input" required maxLength={10} value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Head Name</label>
                  <input type="text" className="form-input" value={form.head_name || ''} onChange={e => setForm(f => ({ ...f, head_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-input" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
};
export default DepartmentsPage;