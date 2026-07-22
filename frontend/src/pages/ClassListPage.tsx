import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Eye, Edit, Trash2, Users } from 'lucide-react';
import { getClasses, deleteClass } from '../api-client';
import { Class } from '../types';
import { useNotification } from '../context/NotificationContext';

export default function ClassListPage() {
  const { showToast } = useNotification();
  const [classes, setClasses] = useState<Class[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadClasses();
  }, []);

  const loadClasses = async () => {
    try {
      const data = await getClasses();
      setClasses(data);
    } catch (error) {
      console.error('Failed to load classes:', error);
      showToast('error', 'Failed to load classes');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete ${name}?`)) return;

    try {
      await deleteClass(id);
      showToast('success', 'Class deleted', `${name} has been removed`);
      loadClasses();
    } catch (error) {
      showToast('error', 'Failed to delete class');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h1 className="page-title">Classes</h1>
            <p className="page-subtitle">Manage class structure and assignments</p>
          </div>
          <Link to="/classes/new" className="btn btn-primary">
            <Plus size={18} />
            Add Class
          </Link>
        </div>
      </div>

      {/* Class Cards */}
      <div className="card">
        {isLoading ? (
          <div className="loading-container">
            <div className="spinner"></div>
          </div>
        ) : classes.length === 0 ? (
          <div className="empty-state">
            <h3 className="empty-state-title">No classes found</h3>
            <p className="empty-state-description">Get started by adding your first class</p>
            <Link to="/classes/new" className="btn btn-primary">
              <Plus size={18} />
              Add Class
            </Link>
          </div>
        ) : (
          <div className="card-body">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 'var(--space-4)' }}>
              {classes.map((cls) => (
                <div
                  key={cls.id}
                  style={{
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-lg)',
                    padding: 'var(--space-5)',
                    backgroundColor: 'var(--color-bg-primary)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-4)' }}>
                    <div>
                      <h3 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 'var(--font-weight-semibold)', marginBottom: 'var(--space-1)' }}>
                        {cls.name}
                      </h3>
                      <span className="badge badge-gray">{cls.academic_year}</span>
                    </div>
                    <div className="table-actions">
                      <Link to={`/classes/${cls.id}`} className="btn btn-ghost btn-icon">
                        <Eye size={16} />
                      </Link>
                      <Link to={`/classes/${cls.id}/edit`} className="btn btn-ghost btn-icon">
                        <Edit size={16} />
                      </Link>
                      <button
                        className="btn btn-ghost btn-icon"
                        onClick={() => handleDelete(cls.id, cls.name)}
                        style={{ color: 'var(--color-error-600)' }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                      <Users size={16} style={{ color: 'var(--color-text-muted)' }} />
                      <span style={{ fontSize: 'var(--font-size-sm)' }}>{cls.student_count} students</span>
                    </div>
                    <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                      Sections: {cls.sections.join(', ')}
                    </div>
                  </div>

                  {cls.class_teacher_name && (
                    <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                      Class Teacher: <span style={{ color: 'var(--color-text-primary)' }}>{cls.class_teacher_name}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
