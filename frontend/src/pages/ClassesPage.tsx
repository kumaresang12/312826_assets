import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_classes, create_class, update_class } from '../api-client';
import type { ClassResponse, ClassesListParams, CreateClassRequest, DAY_OF_WEEK_OPTIONS } from '../types';

export default function ClassesPage() {
  const navigate = useNavigate();
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ClassesListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassResponse | null>(null);
  const [form, setForm] = useState<CreateClassRequest>({
    name: '',
    description: '',
    teacher_id: '',
    schedule: {
      days: [],
      start_time: '',
      end_time: ''
    },
    room: ''
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadClasses = async (params: ClassesListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_classes(params);
      setClasses(response.classes);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClasses(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof ClassesListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingClass) {
        const updated = await update_class(editingClass.id, form);
        setClasses(prev => prev.map(c => c.id === updated.id ? updated : c));
        setToast('Class updated successfully');
      } else {
        const created = await create_class(form);
        setClasses(prev => [...prev, created]);
        setToast('Class created successfully');
      }
      resetForm();
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEdit = (classItem: ClassResponse) => {
    setEditingClass(classItem);
    setForm({
      name: classItem.name,
      description: classItem.description || '',
      teacher_id: classItem.teacher_id,
      schedule: classItem.schedule,
      room: classItem.room || ''
    });
    setShowModal(true);
  };

  const handleViewRoster = (id: string) => {
    navigate(`/classes/${id}/roster`);
  };

  const resetForm = () => {
    setForm({
      name: '',
      description: '',
      teacher_id: '',
      schedule: {
        days: [],
        start_time: '',
        end_time: ''
      },
      room: ''
    });
    setEditingClass(null);
    setShowModal(false);
  };

  const formatSchedule = (schedule: { days: string[]; start_time: string; end_time: string }) => {
    const days = schedule.days.map(d => d.charAt(0).toUpperCase() + d.slice(1)).join(', ');
    return `${days} ${schedule.start_time}-${schedule.end_time}`;
  };

  const handleDayChange = (day: string, checked: boolean) => {
    setForm(prev => ({
      ...prev,
      schedule: {
        ...prev.schedule,
        days: checked
          ? [...prev.schedule.days, day as any]
          : prev.schedule.days.filter(d => d !== day)
      }
    }));
  };

  const columns: Column<ClassResponse>[] = [
    { key: 'name', header: 'Class Name' },
    { key: 'teacher_name', header: 'Teacher' },
    { key: 'room', header: 'Room' },
    {
      key: 'schedule',
      header: 'Schedule',
      render: (value) => formatSchedule(value as any)
    },
    { key: 'enrollment_count', header: 'Students' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button onClick={() => handleViewRoster(row.id)} className="btn btn-primary">
            View Roster
          </button>
          <button onClick={() => handleEdit(row)} className="btn btn-secondary">
            Edit
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Classes</h1>
        <button onClick={() => setShowModal(true)} className="btn btn-primary">
          + Add Class
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="filters">
            <input
              type="text"
              placeholder="Search classes..."
              className="input"
              value={filters.search || ''}
              onChange={(e) => handleFilterChange('search', e.target.value)}
            />
          </div>
        </div>
        <div className="card-body">
          <DataTable
            data={classes}
            columns={columns}
            loading={loading}
            emptyMessage="No classes found"
          />
        </div>
      </div>

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingClass ? 'Edit Class' : 'Add Class'}
              </h2>
              <button onClick={resetForm} className="modal-close">
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="label">Class Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.name}
                    onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="label">Description</label>
                  <textarea
                    className="form-input"
                    value={form.description}
                    onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                    rows={3}
                  />
                </div>
                <div className="form-group">
                  <label className="label">Teacher ID *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.teacher_id}
                    onChange={(e) => setForm(prev => ({ ...prev, teacher_id: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="label">Room</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.room}
                    onChange={(e) => setForm(prev => ({ ...prev, room: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="label">Days *</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {['monday', 'tuesday', 'wednesday', 'thursday', 'friday'].map(day => (
                      <label key={day} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <input
                          type="checkbox"
                          checked={form.schedule.days.includes(day as any)}
                          onChange={(e) => handleDayChange(day, e.target.checked)}
                        />
                        {day.charAt(0).toUpperCase() + day.slice(1)}
                      </label>
                    ))}
                  </div>
                </div>
                <div className="form-group">
                  <label className="label">Start Time *</label>
                  <input
                    type="time"
                    className="form-input"
                    value={form.schedule.start_time}
                    onChange={(e) => setForm(prev => ({
                      ...prev,
                      schedule: { ...prev.schedule, start_time: e.target.value }
                    }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="label">End Time *</label>
                  <input
                    type="time"
                    className="form-input"
                    value={form.schedule.end_time}
                    onChange={(e) => setForm(prev => ({
                      ...prev,
                      schedule: { ...prev.schedule, end_time: e.target.value }
                    }))}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={resetForm} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingClass ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}