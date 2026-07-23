import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Edit, Trash2 } from 'lucide-react';
import { api } from '../../api-client';
import type { Class } from '../../types';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Badge from '../../components/common/Badge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { useToast } from '../../context/ToastContext';

export default function ClassesListPage() {
  const { showToast } = useToast();
  const [classes, setClasses] = useState<Class[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => { fetchClasses(); }, []);

  const fetchClasses = async () => {
    setIsLoading(true);
    try {
      const response = await api.getClasses();
      setClasses(response.items || []);
    } catch (error) {
      console.error('Failed to fetch classes:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setIsDeleting(true);
    try {
      await api.deleteClass(deleteId);
      showToast('success', 'Success', 'Class deleted');
      fetchClasses();
    } catch (error) {
      showToast('error', 'Error', 'Failed to delete class');
    } finally {
      setIsDeleting(false);
      setDeleteId(null);
    }
  };

  if (isLoading) return <div className="loading-container"><LoadingSpinner /></div>;

  return (
    <div className="page-container">
      <div className="page-header">
        <div><h1 className="page-title">Classes</h1><p className="page-subtitle">Manage classes and sections</p></div>
        <Link to="/classes/new" className="btn btn-primary"><Plus size={16} />Add Class</Link>
      </div>
      <div className="grid grid-cols-3 gap-4">
        {classes.map((cls) => (
          <div key={cls.id} className="card">
            <div className="card-body">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="font-semibold">{cls.name}</h3>
                  <p className="text-sm text-muted">{cls.academic_year}</p>
                </div>
                <Badge variant={cls.status === 'active' ? 'success' : 'gray'}>{cls.status}</Badge>
              </div>
              <div className="mb-4">
                <div className="text-sm text-muted mb-1">Sections</div>
                <div className="tag-list">
                  {cls.sections.map((section) => (
                    <span key={section.id} className="tag">{section.name} ({section.student_count})</span>
                  ))}
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted">{cls.total_students} students</span>
                <div className="flex gap-2">
                  <Link to={`/classes/${cls.id}/edit`} className="btn btn-ghost btn-sm"><Edit size={14} /></Link>
                  <button className="btn btn-ghost btn-sm" onClick={() => setDeleteId(cls.id)}><Trash2 size={14} /></button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
      <ConfirmDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} title="Delete Class" message="Are you sure you want to delete this class?" confirmText="Delete" isLoading={isDeleting} />
    </div>
  );
}
