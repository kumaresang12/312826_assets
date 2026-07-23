import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Search, Eye, Edit, Trash2 } from 'lucide-react';
import { apiClient } from '../../api-client';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';
import Table from '../../components/common/Table';
import Pagination from '../../components/common/Pagination';
import Badge from '../../components/common/Badge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import type { Teacher } from '../../types';

export default function TeacherListPage() {
  const navigate = useNavigate();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const fetchTeachers = async () => {
      setLoading(true);
      try {
        const response = await apiClient.getTeachers({
          search: search || undefined,
          page,
          page_size: 20,
        });
        setTeachers(response.items);
        setTotalPages(response.total_pages);
        setTotal(response.total);
      } catch (error) {
        console.error('Failed to fetch teachers:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchTeachers();
  }, [search, page]);

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await apiClient.deleteTeacher(deleteId);
      setTeachers(teachers.filter(t => t.id !== deleteId));
      setDeleteId(null);
    } catch (error) {
      console.error('Failed to delete teacher:', error);
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Teacher',
      sortable: true,
      render: (teacher: Teacher) => (
        <div>
          <div style={{ fontWeight: 'var(--font-weight-medium)' }}>{teacher.name}</div>
          <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>
            {teacher.email}
          </div>
        </div>
      ),
    },
    { key: 'department', label: 'Department' },
    { key: 'phone', label: 'Phone' },
    {
      key: 'is_class_teacher',
      label: 'Class Teacher',
      render: (teacher: Teacher) => teacher.is_class_teacher ? (
        <Badge variant="primary">Yes</Badge>
      ) : (
        <Badge variant="default">No</Badge>
      ),
    },
    {
      key: 'submission_percentage',
      label: 'Submission Rate',
      render: (teacher: Teacher) => (
        <Badge variant={teacher.submission_percentage >= 80 ? 'success' : 'warning'}>
          {teacher.submission_percentage}%
        </Badge>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (teacher: Teacher) => (
        <div className="table-actions">
          <Button
            variant="ghost"
            size="sm"
            icon={<Eye size={16} />}
            onClick={() => navigate(`/teachers/${teacher.id}`)}
          />
          <Button
            variant="ghost"
            size="sm"
            icon={<Edit size={16} />}
            onClick={() => navigate(`/teachers/${teacher.id}/edit`)}
          />
          <Button
            variant="ghost"
            size="sm"
            icon={<Trash2 size={16} />}
            onClick={() => setDeleteId(teacher.id)}
          />
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Teachers"
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Teachers' },
        ]}
        actions={
          <Link to="/teachers/new">
            <Button icon={<Plus size={16} />}>Add Teacher</Button>
          </Link>
        }
      />

      <div className="table-container">
        <div className="table-toolbar">
          <div className="table-filters">
            <div className="table-search">
              <Search className="table-search-icon" />
              <input
                type="text"
                placeholder="Search teachers..."
                className="table-search-input"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>
        </div>

        <Table
          columns={columns}
          data={teachers}
          keyExtractor={(t) => t.id}
          loading={loading}
          emptyMessage="No teachers found"
        />

        <div className="table-footer">
          <div className="table-info">
            Showing {teachers.length} of {total} teachers
          </div>
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </div>
      </div>

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Teacher"
        message="Are you sure you want to delete this teacher? This action cannot be undone."
        confirmLabel="Delete"
        loading={deleting}
      />
    </>
  );
}
