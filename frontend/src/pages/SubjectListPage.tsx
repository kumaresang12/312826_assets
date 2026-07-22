import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Edit, Trash2 } from 'lucide-react';
import { getSubjects, deleteSubject } from '../api-client';
import { Subject } from '../types';
import { useNotification } from '../context/NotificationContext';

export default function SubjectListPage() {
  const { showToast } = useNotification();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadSubjects();
  }, []);

  const loadSubjects = async () => {
    try {
      const data = await getSubjects();
      setSubjects(data);
    } catch (error) {
      console.error('Failed to load subjects:', error);
      showToast('error', 'Failed to load subjects');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete ${name}?`)) return;

    try {
      await deleteSubject(id);
      showToast('success', 'Subject deleted', `${name} has been removed`);
      loadSubjects();
    } catch (error) {
      showToast('error', 'Failed to delete subject');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h1 className="page-title">Subjects</h1>
            <p className="page-subtitle">Manage subjects and curriculum</p>
          </div>
          <Link to="/subjects/new" className="btn btn-primary">
            <Plus size={18} />
            Add Subject
          </Link>
        </div>
      </div>

      <div className="card">
        {isLoading ? (
          <div className="loading-container">
            <div className="spinner"></div>
          </div>
        ) : subjects.length === 0 ? (
          <div className="empty-state">
            <h3 className="empty-state-title">No subjects found</h3>
            <p className="empty-state-description">Get started by adding your first subject</p>
            <Link to="/subjects/new" className="btn btn-primary">
              <Plus size={18} />
              Add Subject
            </Link>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Code</th>
                  <th>Classes</th>
                  <th>Weekly Periods</th>
                  <th>Teachers</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {subjects.map((subject) => (
                  <tr key={subject.id}>
                    <td style={{ fontWeight: 'var(--font-weight-medium)' }}>{subject.name}</td>
                    <td>
                      <span className="badge badge-gray">{subject.code}</span>
                    </td>
                    <td>{subject.assigned_classes.length} classes</td>
                    <td>{subject.weekly_periods}</td>
                    <td>{subject.assigned_teachers.length} teachers</td>
                    <td>
                      <div className="table-actions">
                        <Link to={`/subjects/${subject.id}/edit`} className="btn btn-ghost btn-icon">
                          <Edit size={16} />
                        </Link>
                        <button
                          className="btn btn-ghost btn-icon"
                          onClick={() => handleDelete(subject.id, subject.name)}
                          style={{ color: 'var(--color-error-600)' }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
