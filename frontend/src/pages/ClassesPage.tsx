import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { get_classes, create_class, update_class, delete_class } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ClassResponse, ClassCreateRequest, ClassUpdateRequest, ClassListParams } from '../types';
export default function ClassesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassResponse | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);
  const [pageSize] = useState(20);
  const [filters, setFilters] = useState<ClassListParams>({
    search: '',
    term: '',
    instructor_id: '',
    page,
    page_size: pageSize
  });
  const [formData, setFormData] = useState<ClassCreateRequest>({
    class_code: '',
    class_name: '',
    term: '',
    instructor_id: '',
    max_capacity: 30,
    start_date: '',
    end_date: ''
  });
  const [editFormData, setEditFormData] = useState<ClassUpdateRequest>({});
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_classes(filters);
      setClasses(response.items);
      setTotal(response.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [filters]);
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => {
      setFilters({ ...filters, search: value, page: 1 });
      setPage(1);
    }, 500));
  };
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create_class(formData);
      setShowCreateModal(false);
      setFormData({
        class_code: '',
        class_name: '',
        term: '',
        instructor_id: '',
        max_capacity: 30,
        start_date: '',
        end_date: ''
      });
      setToast('Class created successfully');
      setTimeout(() => setToast(null), 3000);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 5000);
    }
  };
  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClass) return;
    try {
      await update_class(editingClass.id, editFormData);
      setShowEditModal(false);
      setEditingClass(null);
      setEditFormData({});
      setToast('Class updated successfully');
      setTimeout(() => setToast(null), 3000);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 5000);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('This will also delete all enrollments and attendance records. Continue?')) return;
    try {
      await delete_class(id);
      setToast('Class deleted successfully');
      setTimeout(() => setToast(null), 3000);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 5000);
    }
  };
  const openEditModal = (cls: ClassResponse) => {
    setEditingClass(cls);
    setEditFormData({
      class_name: cls.class_name,
      instructor_id: cls.instructor_id,
      schedule: cls.schedule,
      room: cls.room,
      max_capacity: cls.max_capacity,
      start_date: cls.start_date,
      end_date: cls.end_date
    });
    setShowEditModal(true);
  };
  const columns: Column<ClassResponse>[] = [
    {
      key: 'class_code',
      header: 'Class Code',
      render: (value) => <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{String(value)}</span>
    },
    { key: 'class_name', header: 'Class Name' },
    { key: 'term', header: 'Term' },
    { key: 'instructor_name', header: 'Instructor' },
    { key: 'schedule', header: 'Schedule' },
    {
      key: 'enrolled_count',
      header: 'Enrollment',
      render: (_, row) => (
        <span style={{ color: row.enrolled_count >= row.max_capacity ? 'var(--color-error)' : 'var(--color-text-primary)' }}>
          {row.enrolled_count} / {row.max_capacity}
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-icons">
          <button className="icon-button ghost" onClick={() => navigate(`/classes/${row.id}`)}>
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          </button>
          <button className="icon-button ghost" onClick={() => openEditModal(row)}>
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </button>
          <button className="icon-button ghost" onClick={() => handleDelete(row.id)}>
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--spacing-xl)' }}>
        <h1 className="page-title">Classes</h1>
        <button onClick={() => setShowCreateModal(true)}>+ Add Class</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Search</label>
          <input type="text" placeholder="Search by class code or name" defaultValue={filters.search} onChange={handleSearchChange} />
        </div>
        <div className="filter-group">
          <label>Term</label>
          <input type="text" placeholder="e.g. Fall 2024" value={filters.term} onChange={(e) => setFilters({ ...filters, term: e.target.value, page: 1 })} />
        </div>
      </div>
      <div className="table-container">
        <div className="table-header">
          <div>Showing {classes.length} of {total} classes</div>
        </div>
        {loading ? (
          <div style={{ padding: 'var(--spacing-xl)' }}>
            {[1, 2, 3].map(i => <div key={i} className="skeleton skeleton-row"></div>)}
          </div>
        ) : error ? (
          <div style={{ padding: 'var(--spacing-xl)', color: 'var(--color-error)' }}>{error}</div>
        ) : (
          <>
            <DataTable data={classes} columns={columns} />
            <div className="pagination">
              <button onClick={() => { setPage(1); setFilters({ ...filters, page: 1 }); }} disabled={page === 1}>First</button>
              <button onClick={() => { setPage(page - 1); setFilters({ ...filters, page: page - 1 }); }} disabled={page === 1}>Prev</button>
              <span style={{ padding: '0 var(--spacing-md)' }}>Page {page} of {Math.ceil(total / pageSize)}</span>
              <button onClick={() => { setPage(page + 1); setFilters({ ...filters, page: page + 1 }); }} disabled={page >= Math.ceil(total / pageSize)}>Next</button>
              <button onClick={() => { const last = Math.ceil(total / pageSize); setPage(last); setFilters({ ...filters, page: last }); }} disabled={page >= Math.ceil(total / pageSize)}>Last</button>
            </div>
          </>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Class</h2>
              <button className="icon-button ghost" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Class Code *</label>
                  <input type="text" required maxLength={20} value={formData.class_code} onChange={(e) => setFormData({ ...formData, class_code: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Class Name *</label>
                  <input type="text" required value={formData.class_name} onChange={(e) => setFormData({ ...formData, class_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Term *</label>
                  <input type="text" required value={formData.term} onChange={(e) => setFormData({ ...formData, term: e.target.value })} placeholder="e.g. Fall 2024" />
                </div>
                <div className="form-group">
                  <label>Instructor ID *</label>
                  <input type="text" required value={formData.instructor_id} onChange={(e) => setFormData({ ...formData, instructor_id: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Schedule</label>
                  <textarea value={formData.schedule || ''} onChange={(e) => setFormData({ ...formData, schedule: e.target.value })} placeholder="e.g. MWF 10:00-11:30"></textarea>
                </div>
                <div className="form-group">
                  <label>Room</label>
                  <input type="text" value={formData.room || ''} onChange={(e) => setFormData({ ...formData, room: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Max Capacity *</label>
                  <input type="number" required min={1} value={formData.max_capacity} onChange={(e) => setFormData({ ...formData, max_capacity: Number(e.target.value) })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Start Date *</label>
                    <input type="date" required value={formData.start_date} onChange={(e) => setFormData({ ...formData, start_date: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>End Date *</label>
                    <input type="date" required value={formData.end_date} onChange={(e) => setFormData({ ...formData, end_date: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit">Create Class</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showEditModal && editingClass && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Class</h2>
              <button className="icon-button ghost" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Class Code (read-only)</label>
                  <input type="text" readOnly value={editingClass.class_code} style={{ background: 'var(--color-bg-tertiary)', cursor: 'not-allowed' }} />
                </div>
                <div className="form-group">
                  <label>Class Name</label>
                  <input type="text" value={editFormData.class_name || ''} onChange={(e) => setEditFormData({ ...editFormData, class_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Term (read-only)</label>
                  <input type="text" readOnly value={editingClass.term} style={{ background: 'var(--color-bg-tertiary)', cursor: 'not-allowed' }} />
                </div>
                <div className="form-group">
                  <label>Instructor ID</label>
                  <input type="text" value={editFormData.instructor_id || ''} onChange={(e) => setEditFormData({ ...editFormData, instructor_id: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Schedule</label>
                  <textarea value={editFormData.schedule || ''} onChange={(e) => setEditFormData({ ...editFormData, schedule: e.target.value })}></textarea>
                </div>
                <div className="form-group">
                  <label>Room</label>
                  <input type="text" value={editFormData.room || ''} onChange={(e) => setEditFormData({ ...editFormData, room: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Max Capacity</label>
                  <input type="number" min={1} value={editFormData.max_capacity || ''} onChange={(e) => setEditFormData({ ...editFormData, max_capacity: Number(e.target.value) })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Start Date</label>
                    <input type="date" value={editFormData.start_date || ''} onChange={(e) => setEditFormData({ ...editFormData, start_date: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>End Date</label>
                    <input type="date" value={editFormData.end_date || ''} onChange={(e) => setEditFormData({ ...editFormData, end_date: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}